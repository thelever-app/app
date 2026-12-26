import { DuplicateDilemmaError } from '../errors/duplicate-dilemma.error.ts';
import { InvalidRoomSettingError } from '../errors/invalid-room-setting.error.ts';
import { isCategory } from './category.vo.ts';
import {
  type AnyRoundSnapshot,
  CONTENT_AGES,
  CONTENT_COMPROMISING,
  DILEMMA_ORIGINS,
  type DilemmaOrigin,
  type RoundSnapshot,
} from './round.vo.ts';

/** The languages of the app, in which a room can play its dilemmas. */
export const DILEMMA_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'] as const;
/** How long each round gives to answer its dilemma; when it runs out, the dilemma is revealed. */
export const TIMES_PER_DILEMMA_IN_SECONDS = [45, 90, 120, 180] as const;
/** A game plays from 1 to 12 rounds; the ambiences set 8 random ones from every category. */
export const MINIMUM_ROUNDS = 1;
/** The highest id a round may have: what the protocol and the database keep. */
export const MAXIMUM_ROUND_ID = 32_767;
export const MAXIMUM_ROUNDS = 12;
export const DEFAULT_ROUNDS = 8;

/** Nominal: everyone sees who voted what and predicts. Anonymous: only votes, nobody sees anyone's. */
export type RoomVariant = 'nominal' | 'anonymous';
export type DilemmaLanguage = (typeof DILEMMA_LANGUAGES)[number];
export type TimePerDilemmaSeconds = (typeof TIMES_PER_DILEMMA_IN_SECONDS)[number];

/**
 * What every way to play sets up the same: the variant, the content and the rounds. A room adds the
 * time per dilemma; a sent game, its deadline.
 */
export interface PlaySettingsSnapshot<R extends AnyRoundSnapshot = RoundSnapshot> {
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  /** Whether the games may include compromising dilemmas: only in an anonymous game. */
  readonly compromisingDilemmas: boolean;
  readonly dilemmaLanguage: DilemmaLanguage;
  /** The rounds of the game, in the order it plays them. */
  readonly rounds: readonly R[];
  /** Whether the random rounds keep room for dilemmas in exploration. */
  readonly newDilemmas: boolean;
}

export interface RoomSettingsSnapshot extends PlaySettingsSnapshot {
  readonly timePerDilemmaSeconds: TimePerDilemmaSeconds;
}

/**
 * The variant, the content and the rounds a game plays, with the origins its rounds may have: a
 * sent game has no lobby, so none of its rounds is new, and its sender puts the dilemma of each
 * specific one in the round itself.
 */
export class PlaySettingsVO<R extends AnyRoundSnapshot = RoundSnapshot> {
  readonly #settings: PlaySettingsSnapshot<R>;

  constructor(
    settings: PlaySettingsSnapshot<R>,
    origins: readonly DilemmaOrigin[] = DILEMMA_ORIGINS,
  ) {
    if (settings.variant !== 'nominal' && settings.variant !== 'anonymous') {
      throw new InvalidRoomSettingError('variant', settings.variant);
    }
    if (!(DILEMMA_LANGUAGES as readonly string[]).includes(settings.dilemmaLanguage)) {
      throw new InvalidRoomSettingError('dilemma language', settings.dilemmaLanguage);
    }
    if (settings.compromisingDilemmas && settings.variant !== 'anonymous') {
      throw new InvalidRoomSettingError('compromising dilemmas', settings.variant);
    }
    this.#settings = {
      variant: settings.variant,
      adultsOnly: settings.adultsOnly,
      compromisingDilemmas: settings.compromisingDilemmas,
      dilemmaLanguage: settings.dilemmaLanguage,
      rounds: checkedRounds(settings.rounds, settings, origins),
      newDilemmas: settings.newDilemmas,
    };
  }

  get variant(): RoomVariant {
    return this.#settings.variant;
  }

  get adultsOnly(): boolean {
    return this.#settings.adultsOnly;
  }

  get dilemmaLanguage(): DilemmaLanguage {
    return this.#settings.dilemmaLanguage;
  }

  get rounds(): readonly R[] {
    return this.#settings.rounds.map(copyRound);
  }

  get newDilemmas(): boolean {
    return this.#settings.newDilemmas;
  }

  /** The highest minimum age the dilemmas of the game may have. */
  get maximumMinimumAge(): 16 | 18 {
    return this.#settings.adultsOnly ? 18 : 16;
  }

  get compromisingDilemmas(): boolean {
    return this.#settings.compromisingDilemmas;
  }

  toSnapshot(): PlaySettingsSnapshot<R> {
    return { ...this.#settings, rounds: this.rounds };
  }
}

/**
 * How the games of the room are set up: the rounds, which any player changes, and the rest, which
 * only the host does. It lasts across rematches; each game copies it.
 */
export class RoomSettingsVO {
  readonly #play: PlaySettingsVO;
  readonly #timePerDilemmaSeconds: TimePerDilemmaSeconds;

  constructor(settings: RoomSettingsSnapshot) {
    const play = new PlaySettingsVO(settings);
    if (
      !(TIMES_PER_DILEMMA_IN_SECONDS as readonly number[]).includes(settings.timePerDilemmaSeconds)
    ) {
      throw new InvalidRoomSettingError('time per dilemma', settings.timePerDilemmaSeconds);
    }
    this.#play = play;
    this.#timePerDilemmaSeconds = settings.timePerDilemmaSeconds;
  }

  get variant(): RoomVariant {
    return this.#play.variant;
  }

  get adultsOnly(): boolean {
    return this.#play.adultsOnly;
  }

  get dilemmaLanguage(): DilemmaLanguage {
    return this.#play.dilemmaLanguage;
  }

  get rounds(): readonly RoundSnapshot[] {
    return this.#play.rounds;
  }

  get timePerDilemmaSeconds(): TimePerDilemmaSeconds {
    return this.#timePerDilemmaSeconds;
  }

  get newDilemmas(): boolean {
    return this.#play.newDilemmas;
  }

  /** The highest minimum age the dilemmas of the room may have. */
  get maximumMinimumAge(): 16 | 18 {
    return this.#play.maximumMinimumAge;
  }

  get compromisingDilemmas(): boolean {
    return this.#play.compromisingDilemmas;
  }

  /** What the room sets up that every way to play sets up the same. */
  get play(): PlaySettingsVO {
    return this.#play;
  }

  /** New settings with the changes; what is not changed stays. */
  with(changes: Partial<RoomSettingsSnapshot>): RoomSettingsVO {
    return new RoomSettingsVO({ ...this.toSnapshot(), ...changes });
  }

  toSnapshot(): RoomSettingsSnapshot {
    return { ...this.#play.toSnapshot(), timePerDilemmaSeconds: this.#timePerDilemmaSeconds };
  }
}

/**
 * From 1 to 12 rounds, each with an id of its own and an origin the game allows; a random one, with known
 * categories and a content the room allows, and a dilemma in one round only.
 */
function checkedRounds<R extends AnyRoundSnapshot>(
  rounds: readonly R[],
  { adultsOnly, compromisingDilemmas }: PlaySettingsSnapshot<R>,
  origins: readonly DilemmaOrigin[],
): R[] {
  if (rounds.length < MINIMUM_ROUNDS || rounds.length > MAXIMUM_ROUNDS) {
    throw new InvalidRoomSettingError('number of rounds', rounds.length);
  }
  const ids = new Set<number>();
  const dilemmaIds = new Set<string>();
  return rounds.map((round) => {
    if (
      !Number.isInteger(round.id) ||
      round.id < 1 ||
      round.id > MAXIMUM_ROUND_ID ||
      ids.has(round.id)
    ) {
      throw new InvalidRoomSettingError('round id', round.id);
    }
    ids.add(round.id);
    if (!(origins as readonly string[]).includes(round.origin)) {
      throw new InvalidRoomSettingError('dilemma origin', round.origin);
    }
    if (round.origin === 'random') {
      const { categories } = round;
      if (categories !== null) {
        const unknown = categories.find((category) => !isCategory(category));
        if (categories.length === 0 || unknown !== undefined) {
          throw new InvalidRoomSettingError('category', unknown ?? 'none');
        }
      }
      // A known age and compromising, each any where the room does not allow it.
      const { age, compromising } = round.content ?? {};
      const allowed =
        (CONTENT_AGES as readonly unknown[]).includes(age) &&
        (CONTENT_COMPROMISING as readonly unknown[]).includes(compromising) &&
        (age === 'any' || adultsOnly) &&
        (compromising === 'any' || compromisingDilemmas);
      if (!allowed) {
        throw new InvalidRoomSettingError('content of a round', `${age} ${compromising}`);
      }
    }
    if (round.origin === 'specific' && 'dilemma' in round) {
      const { dilemmaId } = round.dilemma ?? {};
      if (typeof dilemmaId !== 'string' || dilemmaId.trim() === '') {
        throw new InvalidRoomSettingError('dilemma of a specific round', dilemmaId);
      }
      if (dilemmaIds.has(dilemmaId)) throw new DuplicateDilemmaError(dilemmaId);
      dilemmaIds.add(dilemmaId);
    }
    return copyRound(round);
  });
}

function copyRound<R extends AnyRoundSnapshot>(round: R): R {
  const copy: AnyRoundSnapshot =
    round.origin === 'random'
      ? {
          id: round.id,
          origin: 'random',
          categories: round.categories && [...new Set(round.categories)],
          content: { age: round.content.age, compromising: round.content.compromising },
        }
      : 'dilemma' in round
        ? { id: round.id, origin: 'specific', dilemma: { ...round.dilemma } }
        : round.origin === 'new'
          ? { id: round.id, origin: 'new' }
          : { id: round.id, origin: 'specific' };
  return copy as R;
}
