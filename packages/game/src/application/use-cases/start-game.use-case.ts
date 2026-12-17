import { keepSomeoneInTheGap } from '../../domain/services/keep-someone-in-the-gap.ts';
import { Game } from '../../domain/entities/game.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import type { ExplorationSlots } from '../../domain/services/compose-game.ts';
import { ambienceOf } from '../../domain/vos/ambience.vo.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { composeDilemmas } from './compose-dilemmas.ts';
import { findChosenDilemmasNow } from './find-lobby-dilemmas.ts';
import { findRoom } from './find-room.ts';
import { notifyRoom } from './notify-room.ts';
import { playersOf, recordUsage } from './record-usage.ts';
import type { Usage } from '../ports/usage.port.ts';

export interface StartGameInput {
  readonly roomId: string;
  /** The host, who starts it. */
  readonly playerId: string;
}

export interface StartGameOutput {
  readonly gameId: string;
}

/**
 * The host starts the game the lobby got ready: it is put together from the rounds of the room,
 * with the dilemmas the players put as the catalog has them now, spaced and with what nobody in
 * the room has played first, and goes straight into the decision phase with everyone in the room,
 * and the time of its first round starts.
 */
export class StartGameUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #notifier: PlayerNotifier;
  readonly #idGenerator: IdGenerator;
  readonly #randomness: Randomness;
  readonly #clock: Clock;
  readonly #explorationSlots: ExplorationSlots;
  readonly #candidatesPerRound: number;
  readonly #usage: Usage;

  constructor(
    ports: {
      readonly roomRepository: RoomRepository;
      readonly gameRepository: GameRepository;
      readonly dilemmaCatalog: DilemmaCatalog;
      readonly notifier: PlayerNotifier;
      readonly idGenerator: IdGenerator;
      readonly randomness: Randomness;
      readonly clock: Clock;
    },
    explorationSlots: ExplorationSlots,
    /**
     * How many candidates a round draws its dilemma from, at most: enough to space it and for
     * rounds of categories in common, never the whole catalog. A setting, not a rule of the game.
     */
    candidatesPerRound: number,
    usage: Usage,
  ) {
    this.#roomRepository = ports.roomRepository;
    this.#gameRepository = ports.gameRepository;
    this.#dilemmaCatalog = ports.dilemmaCatalog;
    this.#notifier = ports.notifier;
    this.#idGenerator = ports.idGenerator;
    this.#randomness = ports.randomness;
    this.#clock = ports.clock;
    this.#explorationSlots = explorationSlots;
    this.#candidatesPerRound = candidatesPerRound;
    this.#usage = usage;
  }

  async execute({ roomId, playerId }: StartGameInput): Promise<StartGameOutput> {
    const room = await findRoom(this.#roomRepository, roomId);
    // Nothing is put together for a game that cannot start.
    room.ensureCanStartGame(playerId);
    // What the players put may have changed since, as an edit or the team made it for adults.
    room.refreshChosenDilemmas(await findChosenDilemmasNow(this.#dilemmaCatalog, room));
    const { settings } = room;

    const dilemmas = await composeDilemmas(
      {
        settings: settings.play,
        chosenDilemmas: room.chosenDilemmas,
        playsTheGap: room.playsTheGap,
        playedDilemmaIds: room.playedDilemmaIds,
        playedBy: room.playedBy,
      },
      {
        dilemmaCatalog: this.#dilemmaCatalog,
        randomness: this.#randomness,
        explorationSlots: this.#explorationSlots,
        candidatesPerRound: this.#candidatesPerRound,
      },
    );
    const game = Game.create(
      {
        roomId: room.id,
        dilemmas,
        settings: {
          ambience: ambienceOf(settings),
          variant: settings.variant,
          dilemmaLanguage: settings.dilemmaLanguage,
          timePerDilemmaSeconds: settings.timePerDilemmaSeconds,
        },
      },
      this.#idGenerator,
    );
    room.startGame(playerId, game.id);
    game.start(room.players, this.#clock.now(), this.#randomness);
    keepSomeoneInTheGap(room, game, this.#randomness);
    const events = room.pullEvents();
    await this.#gameRepository.save(game);
    await this.#roomRepository.save(room);
    await recordUsage(this.#usage, {
      kind: 'game-started',
      ...playersOf(room, game),
      roomId: room.id,
      gameId: game.id,
    });
    await notifyRoom(room, events, this.#notifier);

    return { gameId: game.id };
  }
}
