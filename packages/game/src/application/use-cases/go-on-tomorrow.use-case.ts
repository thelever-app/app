import { SENT_GAME_DILEMMAS, SentGame } from '../../domain/entities/sent-game.ts';
import { GameNotEndedError } from '../../domain/errors/game-not-ended.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { LinkIdGenerator } from '../../domain/ports/link-id-generator.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import type { ExplorationSlots } from '../../domain/services/compose-game.ts';
import { ambienceOf, playSettingsForTomorrow } from '../../domain/vos/ambience.vo.ts';
import { IdentityNotInRoomError } from '../errors/identity-not-in-room.error.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { composeDilemmas } from './compose-dilemmas.ts';
import { findCurrentGame } from './find-current-game.ts';
import { notifyRoom } from './notify-room.ts';
import { recordUsage } from './record-usage.ts';

export interface GoOnTomorrowInput {
  readonly roomId: string;
  /** Who goes on tomorrow, from their verified token: a player still in the room. */
  readonly identity: string;
  /** How their device says when the game closes, as its message to the group says it. */
  readonly deadlineText: string;
}

export interface GoOnTomorrowOutput {
  readonly sentGameId: string;
  readonly deadlineAt: Date;
  /** Who sent it: another player if they were first. */
  readonly senderNickname: string;
}

/**
 * Once the game of a room has ended, any player sends the group a game to go on tomorrow (glossary,
 * «Seguir mañana»): for everyone who has played in the room, with the settings of the room, five
 * random dilemmas it has not played and a deadline of 24 hours. There is one per room: who comes
 * second gets the one already sent.
 */
export class GoOnTomorrowUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #sentGameRepository: SentGameRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #notifier: PlayerNotifier;
  readonly #idGenerator: IdGenerator;
  readonly #linkIdGenerator: LinkIdGenerator;
  readonly #randomness: Randomness;
  readonly #clock: Clock;
  readonly #usage: Usage;
  readonly #explorationSlots: ExplorationSlots;
  readonly #candidatesPerRound: number;

  constructor(
    ports: {
      readonly roomRepository: RoomRepository;
      readonly gameRepository: GameRepository;
      readonly sentGameRepository: SentGameRepository;
      readonly dilemmaCatalog: DilemmaCatalog;
      readonly notifier: PlayerNotifier;
      readonly idGenerator: IdGenerator;
      readonly linkIdGenerator: LinkIdGenerator;
      readonly randomness: Randomness;
      readonly clock: Clock;
      readonly usage: Usage;
    },
    explorationSlots: ExplorationSlots,
    candidatesPerRound: number,
  ) {
    this.#roomRepository = ports.roomRepository;
    this.#gameRepository = ports.gameRepository;
    this.#sentGameRepository = ports.sentGameRepository;
    this.#dilemmaCatalog = ports.dilemmaCatalog;
    this.#notifier = ports.notifier;
    this.#idGenerator = ports.idGenerator;
    this.#linkIdGenerator = ports.linkIdGenerator;
    this.#randomness = ports.randomness;
    this.#clock = ports.clock;
    this.#usage = ports.usage;
    this.#explorationSlots = explorationSlots;
    this.#candidatesPerRound = candidatesPerRound;
  }

  async execute({
    roomId,
    identity,
    deadlineText,
  }: GoOnTomorrowInput): Promise<GoOnTomorrowOutput> {
    const { room, game } = await findCurrentGame(
      this.#roomRepository,
      this.#gameRepository,
      roomId,
    );
    const player = room.playerWith(identity);
    if (!player || room.hasLeft(player.id)) throw new IdentityNotInRoomError(roomId);
    if (game.stage.kind !== 'ended') throw new GameNotEndedError(game.id);

    const already =
      room.gameForTomorrowId === null
        ? undefined
        : await this.#sentGameRepository.findById(room.gameForTomorrowId);
    if (already) return outputOf(already);

    const group = room.groupForTomorrow(player.id);
    const play = playSettingsForTomorrow(room.settings, SENT_GAME_DILEMMAS);
    const settings = {
      ambience: ambienceOf(play, SENT_GAME_DILEMMAS),
      play: play.toSnapshot(),
      deadlineHours: 24 as const,
      deadlineText,
      name: null,
      predictions: SentGame.defaultPredictions(play.variant, group.length),
    };
    // What cannot be sent is not put together.
    SentGame.ensureCanBeSent({
      sender: { nickname: player.nickname, underEighteen: player.underEighteen },
      memberNicknames: group.slice(1).map(({ nickname }) => nickname),
      settings,
    });
    const dilemmas = await composeDilemmas(
      {
        settings: play,
        chosenDilemmas: [],
        playsTheGap: SentGame.playsTheGap(play.variant, group.length),
        playedDilemmaIds: [
          ...new Set([
            ...room.playedDilemmaIds,
            ...game.dilemmas.map(({ dilemmaId }) => dilemmaId),
          ]),
        ],
        playedBy: room.playedBy,
      },
      {
        dilemmaCatalog: this.#dilemmaCatalog,
        randomness: this.#randomness,
        explorationSlots: this.#explorationSlots,
        candidatesPerRound: this.#candidatesPerRound,
      },
    );
    const sent = SentGame.sendToRoom(
      {
        id: this.#linkIdGenerator.generate(),
        members: group.map((member) => ({ ...member, id: this.#idGenerator.generate() })),
        settings,
        dilemmas: dilemmas.map(({ dilemmaId, version, optionIds, hasGap, fixedOrder }) => ({
          dilemmaId,
          version,
          optionIds,
          hasGap,
          fixedOrder,
        })),
        at: this.#clock.now(),
      },
      this.#randomness,
    );
    room.sendGameForTomorrow(
      player.id,
      sent.id,
      dilemmas.map(({ dilemmaId }) => dilemmaId),
    );
    const events = room.pullEvents();
    await this.#sentGameRepository.save(sent);
    await this.#roomRepository.save(room);

    await recordUsage(this.#usage, {
      kind: 'sent-game-sent',
      identity,
      sentGameId: sent.id,
      members: group.length,
      deadlineHours: settings.deadlineHours,
      fromAnother: false,
      fromDilemma: null,
      fromRoom: true,
    });
    await notifyRoom(room, events, this.#notifier);
    return outputOf(sent);
  }
}

function outputOf(sent: SentGame): GoOnTomorrowOutput {
  return {
    sentGameId: sent.id,
    deadlineAt: sent.deadlineAt,
    senderNickname: sent.members.find(({ id }) => id === sent.senderId)?.nickname ?? '',
  };
}
