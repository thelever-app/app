import {
  DEFAULT_ROUNDS,
  type DilemmaLanguage,
  PlaySettingsVO,
  type PlaySettingsSnapshot,
  RoomSettingsVO,
  type RoomVariant,
  type TimePerDilemmaSeconds,
} from './room-settings.vo.ts';
import {
  randomRound,
  type RandomRoundSnapshot,
  type RoundContent,
  type RoundSnapshot,
} from './round.vo.ts';

/**
 * The presets of a room (glossary, «Ambiente»): nothing in them that the settings cannot set by
 * hand. The room does not keep which one it was made with: it is told from its configuration.
 */
export const AMBIENCES = ['classic', 'classic-no-filter', 'spicy', 'spicy-no-filter'] as const;

export type Ambience = (typeof AMBIENCES)[number];

/** A configuration that is none of the ambiences (glossary, «Personalizada»). */
export type AmbienceOrCustom = Ambience | 'custom';

/** What choosing an ambience keeps of the configuration it had. */
export interface KeptSettings {
  readonly dilemmaLanguage: DilemmaLanguage;
  readonly timePerDilemmaSeconds: TimePerDilemmaSeconds;
  readonly newDilemmas: boolean;
}

/** What a new room keeps apart from its ambience: 120 seconds per dilemma and new dilemmas. */
export function keptForANewRoom(dilemmaLanguage: string): KeptSettings {
  return {
    dilemmaLanguage: dilemmaLanguage as DilemmaLanguage,
    timePerDilemmaSeconds: 120,
    newDilemmas: true,
  };
}

/**
 * What an ambience sets, and choosing it in the settings fills in: everything but what it keeps of
 * the configuration it had.
 */
export interface AmbienceConfiguration {
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
  /** The content of each of its 8 random rounds from every category, in order. */
  readonly contents: readonly RoundContent[];
}

const ANY: RoundContent = { age: 'any', compromising: 'any' };
const ADULTS: RoundContent = { age: 'adults-only', compromising: 'any' };
const COMPROMISING: RoundContent = { age: 'any', compromising: 'yes' };
const BOTH: RoundContent = { age: 'adults-only', compromising: 'yes' };

const PRESETS: Readonly<Record<Ambience, AmbienceConfiguration>> = {
  classic: {
    variant: 'nominal',
    adultsOnly: false,
    compromisingDilemmas: false,
    contents: Array.from({ length: DEFAULT_ROUNDS }, () => ANY),
  },
  'classic-no-filter': {
    variant: 'anonymous',
    adultsOnly: false,
    compromisingDilemmas: true,
    contents: Array.from({ length: DEFAULT_ROUNDS }, (_, index) =>
      index % 2 === 1 ? COMPROMISING : ANY,
    ),
  },
  spicy: {
    variant: 'nominal',
    adultsOnly: true,
    compromisingDilemmas: false,
    contents: Array.from({ length: DEFAULT_ROUNDS }, (_, index) =>
      index % 2 === 1 ? ADULTS : ANY,
    ),
  },
  'spicy-no-filter': {
    variant: 'anonymous',
    adultsOnly: true,
    compromisingDilemmas: true,
    contents: Array.from(
      { length: DEFAULT_ROUNDS },
      (_, index) => [ANY, COMPROMISING, ADULTS, BOTH][index % 4]!,
    ),
  },
};

export function configurationOf(ambience: Ambience): AmbienceConfiguration {
  return PRESETS[ambience];
}

/** The configuration of the ambience, keeping the language, the time per dilemma and new dilemmas. */
export function settingsOf(ambience: Ambience, kept: KeptSettings): RoomSettingsVO {
  return new RoomSettingsVO({
    ...playSettingsOf(ambience, kept).toSnapshot(),
    timePerDilemmaSeconds: kept.timePerDilemmaSeconds,
  });
}

/**
 * What the ambience sets up that every way to play sets up the same, keeping the language and new
 * dilemmas; with fewer rounds, its first ones, as a sent game plays it.
 */
export function playSettingsOf(
  ambience: Ambience,
  kept: Pick<KeptSettings, 'dilemmaLanguage' | 'newDilemmas'>,
  rounds?: number,
): PlaySettingsVO<RandomRoundSnapshot> {
  const { contents, ...preset } = PRESETS[ambience];
  return new PlaySettingsVO<RandomRoundSnapshot>({
    ...preset,
    dilemmaLanguage: kept.dilemmaLanguage,
    newDilemmas: kept.newDilemmas,
    rounds: contents
      .slice(0, rounds ?? contents.length)
      .map((content, index) => randomRound(index + 1, content)),
  });
}

/**
 * The ambience whose configuration the room has, or custom: its variant, adults only, compromising
 * dilemmas and its rounds, but not the language, the time or new dilemmas. A round may have a
 * dilemma a player puts in it, as round 1 of a room made from the public web does, and still be of
 * the ambience.
 */
export function ambienceOf(
  settings: { toSnapshot(): PlaySettingsSnapshot },
  rounds?: number,
): AmbienceOrCustom {
  const snapshot = settings.toSnapshot();
  return (
    AMBIENCES.find((ambience) => {
      const preset = PRESETS[ambience];
      const contents = preset.contents.slice(0, rounds ?? preset.contents.length);
      return matches(snapshot, { ...preset, contents });
    }) ?? 'custom'
  );
}

/**
 * What the game for tomorrow of a room plays (glossary, «Seguir mañana»): the settings of the room,
 * with that many rounds, all of them random. A room of an ambience plays the first ones of the
 * ambience, whichever a player put a dilemma in; a custom one, its own in order, again from the first
 * if they are fewer.
 */
export function playSettingsForTomorrow(
  settings: RoomSettingsVO,
  rounds: number,
): PlaySettingsVO<RandomRoundSnapshot> {
  const ambience = ambienceOf(settings);
  const { dilemmaLanguage, newDilemmas } = settings;
  if (ambience !== 'custom') {
    return playSettingsOf(ambience, { dilemmaLanguage, newDilemmas }, rounds);
  }
  const own = settings.rounds;
  return new PlaySettingsVO<RandomRoundSnapshot>({
    variant: settings.variant,
    adultsOnly: settings.adultsOnly,
    compromisingDilemmas: settings.compromisingDilemmas,
    dilemmaLanguage,
    newDilemmas,
    rounds: Array.from({ length: rounds }, (_, index) => {
      const round = own[index % own.length] as RoundSnapshot;
      return round.origin === 'random' ? { ...round, id: index + 1 } : randomRound(index + 1);
    }),
  });
}

function matches(settings: PlaySettingsSnapshot, preset: AmbienceConfiguration): boolean {
  return (
    settings.variant === preset.variant &&
    settings.adultsOnly === preset.adultsOnly &&
    settings.compromisingDilemmas === preset.compromisingDilemmas &&
    settings.rounds.length === preset.contents.length &&
    settings.rounds.every((round, index) => follows(round, preset.contents[index]!))
  );
}

function follows(round: RoundSnapshot, content: RoundContent): boolean {
  // Putting a dilemma in a round does not change the configuration.
  if (round.origin !== 'random') return true;
  return (
    round.categories === null &&
    round.content.age === content.age &&
    round.content.compromising === content.compromising
  );
}
