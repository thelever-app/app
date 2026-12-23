import {
  SENT_GAME_DILEMMAS,
  SentGame,
  type DeadlineHours,
  type SentGamePredictions,
} from '../../domain/entities/sent-game.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { LinkIdGenerator } from '../../domain/ports/link-id-generator.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import type { ExplorationSlots } from '../../domain/services/compose-game.ts';
import {
  AMBIENCES,
  ambienceOf,
  playSettingsOf,
  type Ambience,
} from '../../domain/vos/ambience.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { InvalidRoomSettingError } from '../../domain/errors/invalid-room-setting.error.ts';
import type { RoundChange } from '../../domain/entities/room.ts';
import type { SentRoundSnapshot } from '../../domain/vos/round.vo.ts';
import { DilemmaNotSuitableError } from '../../domain/errors/dilemma-not-suitable.error.ts';
import {
  PlaySettingsVO,
  type DilemmaLanguage,
  type RoomVariant,
} from '../../domain/vos/room-settings.vo.ts';
import { ANY_CONTENT } from '../../domain/vos/round.vo.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { composeDilemmas } from './compose-dilemmas.ts';
import { findSentRoundDilemmas } from './find-lobby-dilemmas.ts';
import { recordUsage } from './record-usage.ts';

export interface SendGameInput {
  /** Who sends it, from their verified token. */
  readonly identity: string;
  readonly senderNickname: string;
  readonly senderAvatar: { readonly face: string; readonly hair: string; readonly color: string };
  /** The nicknames of the others, in the order the sender wrote them. */
  readonly memberNicknames: readonly string[];
  /** The ambience the sender chose. */
  readonly ambience: string;
  /**
   * The settings of the game, if the sender changed what the ambience sets; else the ambience's. The
   * rounds whole, random or of a specific dilemma: a sent game has no round of the players.
   */
  readonly settings?: SentGameSettingsInput;
  readonly deadlineHours: number;
  /** How many each member predicts (glossary, «Predicciones»): everyone, or 3 per dilemma if nominal. */
  readonly predictions: string;
  /** How the device of the sender says when it closes, as its message to the group says it. */
  readonly deadlineText: string;
  /** The name the sender gave the game, if any. */
  readonly name?: string;
  /** The language of the device of the sender. */
  readonly dilemmaLanguage: string;
  /** The dilemmas the device of the sender says they played, which the game leaves out. */
  readonly playedDilemmaIds?: readonly string[];
  /** Whether it is another one to the same group, from the end of a sent game. */
  readonly fromAnother?: boolean;
  /** Where the dilemma the sender sends to a group comes from: a result, the catalog or their page. */
  readonly fromDilemma?: 'daily' | 'room' | 'sent-game' | 'catalog' | 'my-dilemmas';
}

export interface SentGameSettingsInput {
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
  readonly newDilemmas: boolean;
  readonly rounds: readonly SentRoundChange[];
}

/** A round as the sender sets it: random, or specific with the dilemma of the catalog they chose. */
export type SentRoundChange =
  | Extract<RoundChange, { readonly origin: 'random' }>
  | { readonly id?: number; readonly origin: 'specific'; readonly dilemmaId: string };

export interface SendGameOutput {
  readonly sentGameId: string;
  readonly deadlineAt: Date;
}

/**
 * The sender sends a game to their group: the members they wrote, the ambience and the settings they
 * chose, with a deadline instead of the time per dilemma. It is put together as a room puts its
 * games, without what the sender played.
 */
export class SendGameUseCase {
  readonly #repository: SentGameRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #sealProvider: SealProvider;
  readonly #idGenerator: IdGenerator;
  readonly #linkIdGenerator: LinkIdGenerator;
  readonly #randomness: Randomness;
  readonly #clock: Clock;
  readonly #explorationSlots: ExplorationSlots;
  readonly #candidatesPerRound: number;
  readonly #usage: Usage;

  constructor(
    ports: {
      readonly repository: SentGameRepository;
      readonly dilemmaCatalog: DilemmaCatalog;
      readonly sealProvider: SealProvider;
      readonly idGenerator: IdGenerator;
      readonly linkIdGenerator: LinkIdGenerator;
      readonly randomness: Randomness;
      readonly clock: Clock;
      readonly usage: Usage;
    },
    explorationSlots: ExplorationSlots,
    candidatesPerRound: number,
  ) {
    this.#repository = ports.repository;
    this.#dilemmaCatalog = ports.dilemmaCatalog;
    this.#sealProvider = ports.sealProvider;
    this.#idGenerator = ports.idGenerator;
    this.#linkIdGenerator = ports.linkIdGenerator;
    this.#randomness = ports.randomness;
    this.#clock = ports.clock;
    this.#usage = ports.usage;
    this.#explorationSlots = explorationSlots;
    this.#candidatesPerRound = candidatesPerRound;
  }

  async execute(input: SendGameInput): Promise<SendGameOutput> {
    if (!(AMBIENCES as readonly string[]).includes(input.ambience)) {
      throw new InvalidRoomSettingError('ambience', input.ambience);
    }
    const dilemmaLanguage = input.dilemmaLanguage as DilemmaLanguage;
    const settings: PlaySettingsVO<SentRoundSnapshot> =
      input.settings === undefined
        ? playSettingsOf(
            input.ambience as Ambience,
            { dilemmaLanguage, newDilemmas: true },
            SENT_GAME_DILEMMAS,
          )
        : await this.#settingsFrom(input.settings, dilemmaLanguage, input.identity);
    const members = 1 + input.memberNicknames.length;
    const { underEighteen } = await this.#sealProvider.sealFor(input.identity);
    const sender = {
      nickname: input.senderNickname,
      avatar: new AvatarVO(
        input.senderAvatar.face,
        input.senderAvatar.hair,
        input.senderAvatar.color,
      ),
      identity: input.identity,
      underEighteen,
    };
    const gameSettings = {
      ambience: ambienceOf(settings, SENT_GAME_DILEMMAS),
      play: settings.toSnapshot(),
      deadlineHours: input.deadlineHours as DeadlineHours,
      deadlineText: input.deadlineText,
      name: input.name ?? null,
      predictions: input.predictions as SentGamePredictions,
    };
    // What cannot be sent is not put together: the members, the deadline and the age come first.
    SentGame.ensureCanBeSent({
      sender,
      memberNicknames: input.memberNicknames,
      settings: gameSettings,
    });

    const dilemmas = await composeDilemmas(
      {
        settings,
        // The sender put the dilemma of each specific round, which nobody in the group chose.
        chosenDilemmas: settings.rounds.flatMap((round) =>
          round.origin === 'specific'
            ? [{ ...round.dilemma, roundId: round.id, playerId: null }]
            : [],
        ),
        playsTheGap: SentGame.playsTheGap(settings.variant, members),
        playedDilemmaIds: input.playedDilemmaIds ?? [],
        playedBy: new Map(),
      },
      {
        dilemmaCatalog: this.#dilemmaCatalog,
        randomness: this.#randomness,
        explorationSlots: this.#explorationSlots,
        candidatesPerRound: this.#candidatesPerRound,
      },
    );
    const game = SentGame.send(
      {
        id: this.#linkIdGenerator.generate(),
        sender,
        memberNicknames: input.memberNicknames,
        settings: gameSettings,
        dilemmas: dilemmas.map(({ dilemmaId, version, optionIds, hasGap, fixedOrder }) => ({
          dilemmaId,
          version,
          optionIds,
          hasGap,
          fixedOrder,
        })),
        at: this.#clock.now(),
        memberIds: Array.from({ length: members }, () => this.#idGenerator.generate()),
      },
      this.#randomness,
    );

    await this.#repository.save(game);
    await recordUsage(this.#usage, {
      kind: 'sent-game-sent',
      identity: input.identity,
      sentGameId: game.id,
      members,
      deadlineHours: gameSettings.deadlineHours,
      fromAnother: input.fromAnother === true,
      fromDilemma: input.fromDilemma ?? null,
      fromRoom: false,
    });
    return { sentGameId: game.id, deadlineAt: game.deadlineAt };
  }

  /**
   * The settings the sender changed, as a room takes them: what the game does not allow goes back
   * to any in the content of each random round, and a specific round must have a dilemma that suits
   * the game.
   */
  async #settingsFrom(
    changed: SentGameSettingsInput,
    dilemmaLanguage: DilemmaLanguage,
    sender: string,
  ): Promise<PlaySettingsVO<SentRoundSnapshot>> {
    const anonymous = changed.variant === 'anonymous';
    const compromisingDilemmas = anonymous && changed.compromisingDilemmas;
    const { adultsOnly } = changed;
    const specificIds = changed.rounds.flatMap((round) =>
      round.origin === 'specific' ? [round.dilemmaId] : [],
    );
    const found = await findSentRoundDilemmas(
      this.#dilemmaCatalog,
      dilemmaLanguage,
      specificIds,
      sender,
    );
    const rounds = changed.rounds.map((change, index): SentRoundSnapshot => {
      const id = index + 1;
      if (change.origin === 'random') {
        const { age, compromising } = change.content ?? ANY_CONTENT;
        return {
          id,
          origin: 'random',
          categories: change.categories,
          content: {
            age: adultsOnly ? age : 'any',
            compromising: compromisingDilemmas ? compromising : 'any',
          },
        };
      }
      // Whatever the message says: a sent game has no round for a new dilemma.
      if ((change.origin as string) !== 'specific') {
        throw new InvalidRoomSettingError('origin of a round', change.origin);
      }
      const dilemma = found.find(({ dilemmaId }) => dilemmaId === change.dilemmaId);
      const suits =
        dilemma !== undefined &&
        dilemma.minimumAge <= (adultsOnly ? 18 : 16) &&
        (!dilemma.compromising || compromisingDilemmas);
      if (!suits) throw new DilemmaNotSuitableError(change.dilemmaId);
      const { dilemmaId, type, scale, minimumAge, hasGap, compromising } = dilemma;
      return {
        id,
        origin: 'specific',
        dilemma: {
          dilemmaId,
          type,
          scale,
          minimumAge,
          hasGap,
          compromising,
          private: dilemma.private,
        },
      };
    });
    return new PlaySettingsVO(
      {
        variant: changed.variant,
        adultsOnly,
        compromisingDilemmas,
        dilemmaLanguage,
        newDilemmas: changed.newDilemmas,
        rounds,
      },
      ['random', 'specific'],
    );
  }
}
