import { Dilemma, type DilemmaRepository, type IdGenerator } from '@thelever-app/dilemmas';
import { GAP_MARKER } from '@thelever-app/dilemmas/published';
import { SEED_DILEMMAS } from '@thelever-app/dilemmas/seed';
import type { CatalogEntry, RoundSetting, RoundView } from './driver.ts';

/** A dilemma of the test data, with what a scenario checks of it. */
export interface TestDilemma extends CatalogEntry {
  readonly dilemmaId: string;
  /** The language it is written in, which a room must play in to find it. */
  readonly language: string;
  /** Its text and its options in other languages, option n translating option n. */
  readonly translations: readonly TestTranslation[];
  readonly tags: readonly string[];
  readonly options: readonly string[];
  /** Whether every player sees its options in this order. */
  readonly fixedOrder: boolean;
}

/** A dilemma of the test data in another language. */
export interface TestTranslation {
  readonly language: string;
  readonly text: string;
  readonly options: readonly string[];
}

/** The two options almost every dilemma of the test data has. */
export const OPTION_TEXTS = ['Pull the lever', 'Do nothing'] as const;

/** The four options of the dilemma of the test data that has four. */
export const FOUR_OPTION_TEXTS = [
  'Save the child',
  'Save the doctor',
  'Save the athlete',
  'Save the old man',
] as const;

/** The three options of the dilemmas of the test data that have three. */
export const THREE_OPTION_TEXTS = [
  'Save the child',
  'Save the doctor',
  'Save the athlete',
] as const;

function dilemmas(
  prefix: string,
  count: number,
  {
    minimumAge = 16,
    category = 'life-and-death',
    tags = [],
    status = 'in-catalog',
    options = OPTION_TEXTS,
    language = 'es',
    translations = [],
    gap = false,
    type = 'standard',
    scale = 'everyday',
    fixedOrder = false,
    compromising = false,
  }: Partial<Omit<TestDilemma, 'dilemmaId' | 'text' | 'hasGap'>> & { readonly gap?: boolean },
): TestDilemma[] {
  return Array.from({ length: count }, (_, index) => ({
    dilemmaId: `${prefix}-${index + 1}`,
    text: `Text of ${prefix}-${index + 1}${gap ? ` about ${GAP_MARKER}` : ''}`,
    minimumAge,
    category,
    tags,
    status,
    options,
    language,
    translations,
    type,
    scale,
    fixedOrder,
    hasGap: gap,
    compromising,
  }));
}

/** The options of the dilemma of the test data with a fixed order, in that order. */
export const FIXED_ORDER_TEXTS = ['Half', 'A third', 'A tenth'] as const;

/** The options of the dilemma of the test data written in Spanish, and translated into English. */
export const SPANISH_OPTION_TEXTS = ['Tirar de la palanca', 'No hacer nada'] as const;

/**
 * Test data, enough for every scenario of the lobby and the decision phase:
 * - in life-and-death, 8 dilemmas suitable from 16 and tagged "family", so a search for it fills
 *   a game of 8; 30 for adults, so an adults-only room of every category almost surely plays
 *   some; and new dilemmas for each age;
 * - in honesty, 8 dilemmas and 2 new ones, to choose categories;
 * - in loyalty, 10 dilemmas with the gap "someone in the group", as many as the biggest room of
 *   the scenarios has players, and one with three options, for the host to pick; in work and
 *   money, one with four and one with three in a fixed order;
 * - in technology and the future, 12 game theory dilemmas, 12 would-you-rather ones and 12 extreme
 *   ones, so a game of every category would play two of a kind in a row unless it spaces them;
 * - all of them in Spanish but 6 of honesty in French, for a room that changes its language;
 * - in justice, one with its texts in Spanish and a translation into English, and one only in
 *   Spanish, for the language each player reads in;
 * - in justice too, 2 written in English, for a room that plays in English;
 * - in love and relationships, 12 compromising dilemmas and 4 compromising ones for adults, for
 *   the rooms that include them.
 */
export const TEST_DILEMMAS: readonly TestDilemma[] = [
  ...dilemmas('life-and-death', 8, { tags: ['family'] }),
  ...dilemmas('life-and-death-for-adults', 30, { minimumAge: 18 }),
  ...dilemmas('new-life-and-death', 3, { status: 'in-exploration' }),
  ...dilemmas('new-life-and-death-for-adults', 1, { minimumAge: 18, status: 'in-exploration' }),
  ...dilemmas('honesty', 8, { category: 'honesty' }),
  ...dilemmas('new-honesty', 2, { category: 'honesty', status: 'in-exploration' }),
  ...dilemmas('gap', 10, { category: 'loyalty', gap: true }),
  ...dilemmas('three-options', 1, { category: 'loyalty', options: THREE_OPTION_TEXTS }),
  ...dilemmas('four-choices', 1, { category: 'work-and-money', options: FOUR_OPTION_TEXTS }),
  ...dilemmas('fixed-order', 1, {
    category: 'work-and-money',
    options: FIXED_ORDER_TEXTS,
    fixedOrder: true,
  }),
  ...dilemmas('game-theory', 12, { category: 'technology-and-the-future', type: 'game-theory' }),
  ...dilemmas('would-you-rather', 12, {
    category: 'technology-and-the-future',
    type: 'would-you-rather',
  }),
  ...dilemmas('extreme', 12, { category: 'technology-and-the-future', scale: 'extreme' }),
  ...dilemmas('honesty-in-french', 6, { category: 'honesty', language: 'fr' }),
  ...dilemmas('english-version', 1, {
    category: 'justice',
    options: SPANISH_OPTION_TEXTS,
    translations: [
      { language: 'en', text: 'Text of english-version-1 in English', options: OPTION_TEXTS },
    ],
  }),
  ...dilemmas('spanish-only', 1, { category: 'justice' }),
  ...dilemmas('in-english', 2, { category: 'justice', language: 'en' }),
  ...dilemmas('compromising', 12, { category: 'love-and-relationships', compromising: true }),
  ...dilemmas('compromising-for-adults', 4, {
    category: 'love-and-relationships',
    minimumAge: 18,
    compromising: true,
  }),
];

/** The ids of the dilemmas of the test data in the general catalog that a room in that language, for that age, plays. */
export function catalogDilemmasSuiting(language: string, maximumMinimumAge: number): string[] {
  return TEST_DILEMMAS.filter(
    (dilemma) =>
      dilemma.status === 'in-catalog' &&
      dilemma.language === language &&
      dilemma.minimumAge <= maximumMinimumAge,
  ).map(({ dilemmaId }) => dilemmaId);
}

/** The text of the dilemma of the test data in that language. */
export function testTextIn(dilemmaId: string, language: string): string {
  const dilemma = TEST_DILEMMAS.find((candidate) => candidate.dilemmaId === dilemmaId);
  if (!dilemma) throw new Error(`The test data has no dilemma ${dilemmaId}`);
  if (dilemma.language === language) return dilemma.text;
  const translation = dilemma.translations.find((candidate) => candidate.language === language);
  if (!translation) throw new Error(`Dilemma ${dilemmaId} of the test data is not in ${language}`);
  return translation.text;
}

/**
 * The ids of the dilemmas of the test data with the two usual options and no gap, suitable from
 * 16 and not compromising, enough for the largest game: those a game plays when its scenario names
 * those options.
 */
export const TWO_OPTION_DILEMMA_IDS = TEST_DILEMMAS.filter(
  ({ text, minimumAge, status, options, language, compromising }) =>
    language === 'es' &&
    options === OPTION_TEXTS &&
    !text.includes(GAP_MARKER) &&
    minimumAge === 16 &&
    !compromising &&
    status === 'in-catalog',
).map(({ dilemmaId }) => dilemmaId);

/** The ids of the dilemmas of the test data with the gap. */
export const GAP_DILEMMA_IDS = TEST_DILEMMAS.filter(({ text }) => text.includes(GAP_MARKER)).map(
  ({ dilemmaId }) => dilemmaId,
);

/**
 * Test data: how many dilemmas in exploration the room server keeps room for, by the number of
 * random rounds of the game. The same values it is composed with.
 */
export const EXPLORATION_SLOTS = [
  { fromRandomRounds: 6, slots: 2 },
  { fromRandomRounds: 11, slots: 3 },
] as const;

/** How many candidates each round draws from, as the room server does. */
export const CANDIDATES_PER_ROUND = 3;

export function explorationSlotsFor(randomRounds: number): number {
  const rows = EXPLORATION_SLOTS.filter(({ fromRandomRounds }) => fromRandomRounds <= randomRounds);
  return rows.at(-1)?.slots ?? 0;
}

/** A round as a player would set it again, to keep it as it is, with any dilemma put in it. */
export function roundSettingOf(round: RoundView): RoundSetting {
  return round.origin === 'random' ? round : { origin: round.origin };
}

/**
 * The rounds of a game of `count` dilemmas the scenarios name the options of: the rounds a step set
 * keep their setting, and the others, random from every category as a new room has them, get a
 * specific dilemma of the test data with the two usual options that is in no round. None when
 * nothing changes.
 */
export function roundsForAGameOf(
  rounds: readonly RoundView[],
  count: number,
  /** The dilemmas others put in the rounds, which the host does not see. */
  putByOthers: readonly string[] = [],
): RoundSetting[] | undefined {
  const setByAStep = rounds.map((round) =>
    round.origin === 'random' && round.categories === null ? undefined : round,
  );
  const length = Math.max(count, setByAStep.findLastIndex(Boolean) + 1);
  const taken = new Set([
    ...putByOthers,
    ...rounds.flatMap((round) =>
      round.origin !== 'random' && round.dilemmaId ? [round.dilemmaId] : [],
    ),
  ]);
  const free = TWO_OPTION_DILEMMA_IDS.filter((dilemmaId) => !taken.has(dilemmaId));
  const settings = Array.from({ length }, (_, index): RoundSetting => {
    const round = setByAStep[index];
    if (round) return roundSettingOf(round);
    const dilemmaId = free.shift();
    if (!dilemmaId) throw new Error(`The test data has no ${length} dilemmas for a game`);
    return { origin: 'specific', dilemmaId };
  });
  const unchanged =
    length === rounds.length && setByAStep.slice(0, length).every((round) => round !== undefined);
  return unchanged ? undefined : settings;
}

/**
 * What a dilemma of the test data, or of the seed every environment starts with, is: the e2e
 * database has both, since it is set up as the migrate job leaves one.
 */
export function catalogEntryOf(dilemmaId: string): CatalogEntry {
  const test = TEST_DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId);
  if (test) {
    const { text, minimumAge, category, status, type, scale, hasGap, compromising } = test;
    return { text, minimumAge, category, status, type, scale, hasGap, compromising };
  }
  const seed = SEED_DILEMMAS.find(({ id }) => id === dilemmaId);
  if (seed) {
    const { text, minimumAge, category, type, scale, options, compromising } = seed;
    const hasGap = [text, ...options.map((option) => option.text)].some((written) =>
      written.includes(GAP_MARKER),
    );
    return { text, minimumAge, category, status: 'in-catalog', type, scale, hasGap, compromising };
  }
  throw new Error(`The test data has no dilemma ${dilemmaId}`);
}

/** Hands out the ids it is given, in order: the dilemma keeps the id of the test data. */
class FixedIds implements IdGenerator {
  readonly #ids: string[];

  constructor(ids: readonly string[]) {
    this.#ids = [...ids];
  }

  generate(): string {
    const id = this.#ids.shift();
    if (id === undefined) throw new Error('The test data ran out of ids');
    return id;
  }
}

/** Stores the test data, by the curation team, each dilemma in its language, with its status and its translations. */
export async function loadTestDilemmas(repository: DilemmaRepository): Promise<void> {
  for (const test of TEST_DILEMMAS) {
    const { dilemmaId, text, minimumAge, category, tags, status, options, language } = test;
    const { type, scale, fixedOrder, compromising } = test;
    const ids = new FixedIds([
      dilemmaId,
      ...options.map((_, n) => `${dilemmaId}-option-${n + 1}`),
      `${dilemmaId}-public`,
    ]);
    const created = Dilemma.create(
      {
        text,
        language,
        options,
        category,
        tags,
        minimumAge,
        type,
        compromising,
        scale,
        fixedOrder,
      },
      ids,
    ).toSnapshot();
    const original = Dilemma.restore({ ...created, version: { ...created.version, status } });
    await repository.save(original);
    for (const translation of test.translations) {
      const translationId = `${dilemmaId}-${translation.language}`;
      const translationIds = new FixedIds([
        translationId,
        ...translation.options.map((_, n) => `${translationId}-option-${n + 1}`),
        `${translationId}-public`,
      ]);
      await repository.save(
        Dilemma.translate(original, { ...translation, tags: [] }, translationIds),
      );
    }
  }
}
