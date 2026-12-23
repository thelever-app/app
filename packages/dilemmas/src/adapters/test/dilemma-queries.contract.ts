import { describe, expect, it } from 'vitest';
import { InvalidPageError } from '../../application/errors/invalid-page.error.ts';
import type {
  CandidateCriteria,
  DilemmaCriteria,
  DilemmaQueries,
} from '../../application/ports/dilemma-queries.port.ts';
import type { DilemmaRepository } from '../../application/ports/dilemma-repository.port.ts';
import {
  Dilemma,
  type DilemmaStatus,
  type FilterOutcome,
  type Visibility,
} from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import { GAP_MARKER } from '../../domain/vos/gap.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { FixedIdGenerator } from '../../domain/test/support/fixed-id-generator.ts';

/** A dilemma of one option pair at its first version; what is not given, public and in the catalog. */
function catalogDilemma(
  id: string,
  facts: {
    readonly category?: Category;
    readonly text?: string;
    readonly tags?: readonly string[];
    readonly minimumAge?: MinimumAge;
    readonly status?: DilemmaStatus;
    readonly visibility?: Visibility;
    readonly compromising?: boolean;
  } = {},
): Dilemma {
  return Dilemma.restore({
    id,
    publicId: `${id}PublicId`,
    language: 'es',
    creator: { type: 'curation-team' },
    visibility: facts.visibility ?? 'public',
    version: {
      number: 1,
      text: facts.text ?? `TextOf${id}`,
      options: [
        { id: `${id}Option1`, text: 'TestOption1' },
        { id: `${id}Option2`, text: 'TestOption2' },
      ],
      category: facts.category ?? 'honesty',
      tags: facts.tags ?? [],
      minimumAge: facts.minimumAge ?? 16,
      type: 'standard',
      compromising: facts.compromising ?? false,
      scale: 'everyday',
      fixedOrder: false,
      status: facts.status ?? 'in-catalog',
    },
  });
}

/** A draw that leaves nothing out: more than any test saves, none played or excluded. */
const A_GAME = {
  count: 100,
  includeGap: true,
  excludedIds: [],
  content: { age: 'any', compromising: 'any' },
  playedBy: [],
} as const;

/** The ids of the candidates the queries draw, sorted: they come in no order. */
async function idsOf(
  queries: DilemmaQueries,
  criteria: DilemmaCriteria & Partial<CandidateCriteria>,
): Promise<string[]> {
  return (await queries.candidatesOf({ ...A_GAME, ...criteria })).map(({ id }) => id).sort();
}

/** A dilemma of three options at its first version, and at its second, for adults and in another category. */
function threeOptions(): Dilemma {
  return Dilemma.create(
    {
      text: 'TestDilemmaText',
      language: 'es',
      options: ['TestOption1', 'TestOption2', 'TestOption3'],
      category: 'honesty',
      tags: ['testtag1', 'testtag2'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(
      'TestDilemmaId',
      'TestOptionId1',
      'TestOptionId2',
      'TestOptionId3',
      'TestDilemmaPublicId',
    ),
  );
}

function revised(): Dilemma {
  const revisedDilemma = threeOptions();
  revisedDilemma.revise(
    {
      text: 'TestRevisedText',
      options: [
        { id: 'TestOptionId1', text: 'TestOption1' },
        { id: 'TestOptionId3', text: `TestOption3 about ${GAP_MARKER}` },
      ],
      category: 'loyalty',
      tags: ['testtag3'],
      minimumAge: 18,
      type: 'game-theory',
      compromising: false,
      scale: 'extreme',
      fixedOrder: false,
    },
    new FixedIdGenerator(),
  );
  return revisedDilemma;
}

/** The English translation of the first version of threeOptions(). */
function translation(): Dilemma {
  return Dilemma.translate(
    threeOptions(),
    {
      language: 'en',
      text: 'TestTranslatedText',
      options: ['TestTranslatedOption1', 'TestTranslatedOption2', 'TestTranslatedOption3'],
      tags: [],
    },
    new FixedIdGenerator(
      'TestTranslationId',
      'TestTrOption1',
      'TestTrOption2',
      'TestTrOption3',
      'TestTranslationPublicId',
    ),
  );
}

/**
 * threeOptions() at its second version, now compromising and with a new text, and the English
 * translation of its first version, not compromising, which the translator has not caught up with.
 */
function compromisingWithAnOutdatedTranslation(): Dilemma[] {
  const original = threeOptions();
  const outdated = translation();
  original.revise(
    {
      text: 'TestRevisedText',
      options: original.options,
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: true,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(),
  );
  return [threeOptions(), original, outdated];
}

/** A private dilemma of that player at its first version, as the filter left it. */
function privateDilemma(id: string, identity: string, filter: FilterOutcome = 'approved'): Dilemma {
  return Dilemma.createPrivate(
    {
      text: `TextOf${id}`,
      language: 'es',
      options: [{ text: 'TestOption1' }, { text: 'TestOption2' }],
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    identity,
    filter,
    new FixedIdGenerator(id, `${id}Option1`, `${id}Option2`, `${id}PublicId`),
  );
}

/** Its English translation, at the version of the original. */
function inEnglish(original: Dilemma): Dilemma {
  const id = `${original.id}En`;
  return Dilemma.translate(
    original,
    {
      language: 'en',
      text: `${original.text}En`,
      options: ['TestOption1En', 'TestOption2En'],
      tags: [],
    },
    new FixedIdGenerator(id, `${id}Option1`, `${id}Option2`, `${id}PublicId`),
  );
}

const TEN_IDS = Array.from({ length: 10 }, (_, index) => `TestDilemma${index}`);

/** Ten dilemmas alike, TestDilemma0 to TestDilemma9. */
function tenDilemmas(): Dilemma[] {
  return TEN_IDS.map((id) => catalogDilemma(id));
}

const EVERYONE: DilemmaCriteria = {
  maximumMinimumAge: 16,
  status: 'in-catalog',
  includeCompromising: false,
};

/** Big enough for every test to get a single page. */
const ALL = { size: 100 };

/**
 * What every DilemmaQueries must do, in memory or in PostgreSQL (ADR 0002). `create` returns the
 * queries and the repository that saves what they read, with no dilemmas.
 */
export function describeDilemmaQueriesContract(
  name: string,
  create: () => Promise<{
    readonly repository: DilemmaRepository;
    readonly queries: DilemmaQueries;
  }>,
): void {
  /** The ids of the dilemmas a search finds, on one page and in its order. */
  async function idsFound(queries: DilemmaQueries, criteria: DilemmaCriteria) {
    return (await queries.search(criteria, ALL)).summaries.map(({ id }) => id);
  }

  /** A repository with those dilemmas saved, and the queries on it. */
  async function saved(...dilemmas: Dilemma[]) {
    const { repository, queries } = await create();
    for (const dilemma of dilemmas) await repository.save(dilemma);
    return queries;
  }

  describe(`${name} (DilemmaQueries contract)`, () => {
    describe('search', () => {
      it('should give what a list shows of each dilemma, at its current version', async () => {
        // Arrange
        const queries = await saved(threeOptions(), revised());

        // Act
        const { summaries } = await queries.search({ ...EVERYONE, maximumMinimumAge: 18 }, ALL);

        // Assert
        expect(summaries).toEqual([
          {
            id: 'TestDilemmaId',
            publicId: 'TestDilemmaPublicId',
            originalId: 'TestDilemmaId',
            createdAt: expect.any(Date),
            version: 2,
            text: 'TestRevisedText',
            minimumAge: 18,
            category: 'loyalty',
            tags: ['testtag3'],
            optionCount: 2,
            compromising: false,
            type: 'game-theory',
            scale: 'extreme',
            hasGap: true,
          },
        ]);
      });

      it('should tell when each dilemma was created, a later one after an earlier one', async () => {
        // Arrange
        const { repository, queries } = await create();
        await repository.save(catalogDilemma('TestOlderDilemma'));
        await repository.save(catalogDilemma('TestNewerDilemma'));

        // Act
        const { summaries } = await queries.search(EVERYONE, ALL);

        // Assert
        const createdAt = (id: string) =>
          summaries.find((summary) => summary.id === id)!.createdAt.getTime();
        expect(createdAt('TestNewerDilemma')).toBeGreaterThan(createdAt('TestOlderDilemma'));
      });

      it('should find the public dilemmas with that status, by id', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemmaB'),
          catalogDilemma('TestDilemmaA'),
          catalogDilemma('TestNewDilemma', { status: 'in-exploration' }),
        );

        // Act
        const inCatalog = await idsFound(queries, EVERYONE);
        const inExploration = await idsFound(queries, { ...EVERYONE, status: 'in-exploration' });

        // Assert
        expect(inCatalog).toEqual(['TestDilemmaA', 'TestDilemmaB']);
        expect(inExploration).toEqual(['TestNewDilemma']);
      });

      it('should leave out the private dilemmas', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestPrivateDilemma', { visibility: 'private' }),
        );

        // Act & Assert
        expect(await idsFound(queries, EVERYONE)).toEqual([]);
      });

      it('should leave out the dilemmas for adults when the maximum minimum age is 16', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestAdultDilemma', { minimumAge: 18 }),
        );

        // Act
        const forEveryone = await idsFound(queries, EVERYONE);
        const forAdults = await idsFound(queries, { ...EVERYONE, maximumMinimumAge: 18 });

        // Assert
        expect(forEveryone).toEqual(['TestDilemma']);
        expect(forAdults).toEqual(['TestAdultDilemma', 'TestDilemma']);
      });

      it('should leave out the compromising dilemmas unless they are included', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestCompromisingDilemma', { compromising: true }),
        );

        // Act
        const without = await queries.search(EVERYONE, ALL);
        const included = await queries.search({ ...EVERYONE, includeCompromising: true }, ALL);

        // Assert
        expect(without.summaries.map(({ id }) => id)).toEqual(['TestDilemma']);
        expect(included.summaries.map(({ id, compromising }) => ({ id, compromising }))).toEqual([
          { id: 'TestCompromisingDilemma', compromising: true },
          { id: 'TestDilemma', compromising: false },
        ]);
      });

      it('should treat as compromising a translation whose original is compromising now, though it translates an earlier version', async () => {
        // Arrange
        const queries = await saved(...compromisingWithAnOutdatedTranslation());
        const inEnglish = { ...EVERYONE, language: 'en' };

        // Act
        const without = await queries.search(inEnglish, ALL);
        const included = await queries.search({ ...inEnglish, includeCompromising: true }, ALL);

        // Assert
        expect(without.summaries).toEqual([]);
        expect(included.summaries.map(({ id, compromising }) => ({ id, compromising }))).toEqual([
          { id: 'TestTranslationId', compromising: true },
        ]);
      });

      it('should find only the dilemmas of any of the categories given, or of every one without them', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestHonestyDilemma'),
          catalogDilemma('TestLoyaltyDilemma', { category: 'loyalty' }),
          catalogDilemma('TestJusticeDilemma', { category: 'justice' }),
        );

        // Act
        const two = await idsFound(queries, { ...EVERYONE, categories: ['loyalty', 'justice'] });
        const every = await idsFound(queries, EVERYONE);
        const none = await idsFound(queries, { ...EVERYONE, categories: [] });

        // Assert
        expect(two).toEqual(['TestJusticeDilemma', 'TestLoyaltyDilemma']);
        expect(every).toEqual(['TestHonestyDilemma', 'TestJusticeDilemma', 'TestLoyaltyDilemma']);
        expect(none).toEqual([]);
      });

      it('should find only the dilemmas with the ids given', async () => {
        // Arrange
        const queries = await saved(catalogDilemma('TestDilemmaA'), catalogDilemma('TestDilemmaB'));

        // Act
        const given = await idsFound(queries, { ...EVERYONE, dilemmaIds: ['TestDilemmaB'] });
        const none = await idsFound(queries, { ...EVERYONE, dilemmaIds: [] });

        // Assert
        expect(given).toEqual(['TestDilemmaB']);
        expect(none).toEqual([]);
      });

      it('should look only at the current version of each dilemma', async () => {
        // Arrange
        const queries = await saved(threeOptions(), revised());

        // Act & Assert
        expect(await idsFound(queries, { ...EVERYONE, categories: ['honesty'] })).toEqual([]);
      });

      it('should find only the dilemmas written or translated in the language given', async () => {
        // Arrange
        const queries = await saved(threeOptions(), translation());

        // Act
        const english = await idsFound(queries, { ...EVERYONE, language: 'en' });
        const spanish = await idsFound(queries, { ...EVERYONE, language: 'es' });
        const any = await idsFound(queries, EVERYONE);

        // Assert
        expect(english).toEqual(['TestTranslationId']);
        expect(spanish).toEqual(['TestDilemmaId']);
        expect(any).toEqual(['TestDilemmaId', 'TestTranslationId']);
      });

      it('should find, for a player, only their dilemmas with that status, and their translations in the language given', async () => {
        // Arrange
        const mine = privateDilemma('TestMine', 'TestCreator');
        mine.edit(
          {
            text: 'TestChangedText',
            options: mine.options.map(({ id, text }) => ({ id, text })),
            category: 'loyalty',
            tags: [],
            minimumAge: 16,
            type: 'standard',
            compromising: false,
            scale: 'everyday',
            fixedOrder: false,
          },
          'doubtful',
          new FixedIdGenerator(),
        );
        const exploring = privateDilemma('TestMinePublic', 'TestCreator');
        exploring.publish('approved');
        const doubtful = privateDilemma('TestMineDoubtful', 'TestCreator');
        doubtful.publish('approved');
        doubtful.hideByReports();
        const queries = await saved(
          mine,
          inEnglish(mine),
          exploring,
          doubtful,
          privateDilemma('TestMineInReview', 'TestCreator', 'doubtful'),
          privateDilemma('TestOthers', 'TestOtherCreator'),
          catalogDilemma('TestPublic', { status: 'approved' }),
        );
        const approved = { ...EVERYONE, status: 'approved', creator: 'TestCreator' } as const;

        // Act
        const { summaries } = await queries.search({ ...approved, language: 'es' }, ALL);
        const english = await idsFound(queries, { ...approved, language: 'en' });
        const inReview = await idsFound(queries, { ...approved, status: 'in-review' });
        const anyone = await idsFound(queries, { ...EVERYONE, status: 'approved' });

        // Assert
        expect(
          summaries.map(({ id, version, text, category }) => ({ id, version, text, category })),
        ).toEqual([
          { id: 'TestMine', version: 1, text: 'TextOfTestMine', category: 'honesty' },
          {
            id: 'TestMinePublic',
            version: exploring.version,
            text: 'TextOfTestMinePublic',
            category: 'honesty',
          },
        ]);
        expect(english).toEqual(['TestMineEn']);
        expect(inReview).toEqual(['TestMineInReview']);
        expect(anyone).toEqual(['TestPublic']);
      });

      describe('with a text', () => {
        const TRAM = 'Un tranvía sin frenos va hacia cinco personas que trabajan en la vía';

        /** The tram, tagged family, and a dilemma about something else. */
        function tramAndWallet() {
          return saved(
            catalogDilemma('TestTram', { text: TRAM, tags: ['familia'] }),
            catalogDilemma('TestWallet', {
              text: 'Encuentras una cartera con 200 €',
              tags: ['dinero'],
            }),
          );
        }

        it.each(['tranv', 'TRANVIA', 'freno', 'cinco personas'])(
          'should find part of a word of the text, without minding case or accents: %s',
          async (text) => {
            // Arrange
            const queries = await tramAndWallet();

            // Act & Assert
            expect(await idsFound(queries, { ...EVERYONE, text })).toEqual(['TestTram']);
          },
        );

        it('should find a word typed with a wrong letter', async () => {
          // Arrange
          const queries = await tramAndWallet();

          // Act & Assert
          expect(await idsFound(queries, { ...EVERYONE, text: 'tranbia' })).toEqual(['TestTram']);
        });

        it('should find part of a tag', async () => {
          // Arrange
          const queries = await tramAndWallet();

          // Act & Assert
          expect(await idsFound(queries, { ...EVERYONE, text: 'famil' })).toEqual(['TestTram']);
        });

        it('should find only the dilemmas where every word typed is in the text or the tags', async () => {
          // Arrange
          const queries = await tramAndWallet();

          // Act
          const both = await idsFound(queries, { ...EVERYONE, text: 'tranvía familia' });
          const one = await idsFound(queries, { ...EVERYONE, text: 'tranvía dinero' });
          const none = await idsFound(queries, { ...EVERYONE, text: 'amistad' });

          // Assert
          expect(both).toEqual(['TestTram']);
          expect(one).toEqual([]);
          expect(none).toEqual([]);
        });

        it('should put first a whole tag, then what is most like the text typed, then by id', async () => {
          // Arrange
          const queries = await saved(
            catalogDilemma('TestA', { text: 'Un tren con frenos rotos' }),
            catalogDilemma('TestB', { text: 'Pasa un tranvía' }),
            catalogDilemma('TestC', { text: 'Otra cosa', tags: ['tranvia'] }),
            catalogDilemma('TestD', { text: 'Pasa un tranvía lleno' }),
            catalogDilemma('TestE', { text: 'Pasa un tranvía lleno' }),
          );

          // Act & Assert
          expect(await idsFound(queries, { ...EVERYONE, text: 'tranvía' })).toEqual([
            'TestC',
            'TestB',
            'TestD',
            'TestE',
          ]);
        });

        it('should give the best matches page after page, in the same order', async () => {
          // Arrange
          const queries = await saved(
            catalogDilemma('TestA', { text: 'Un tren con frenos rotos' }),
            catalogDilemma('TestB', { text: 'Pasa un tranvía' }),
            catalogDilemma('TestC', { text: 'Otra cosa', tags: ['tranvia'] }),
            catalogDilemma('TestD', { text: 'Pasa un tranvía lleno' }),
            catalogDilemma('TestE', { text: 'Pasa un tranvía lleno' }),
          );
          const criteria = { ...EVERYONE, text: 'tranvía' };

          // Act
          const first = await queries.search(criteria, { size: 2 });
          const second = await queries.search(criteria, { size: 2, after: first.next! });

          // Assert
          expect(first.summaries.map(({ id }) => id)).toEqual(['TestC', 'TestB']);
          expect(second.summaries.map(({ id }) => id)).toEqual(['TestD', 'TestE']);
          expect(second.next).toBeUndefined();
        });
      });

      describe('by pages', () => {
        function five() {
          return saved(
            ...['TestA', 'TestB', 'TestC', 'TestD', 'TestE'].map((id) => catalogDilemma(id)),
          );
        }

        it('should give as many as asked for, and where the next page starts', async () => {
          // Arrange
          const queries = await five();

          // Act
          const first = await queries.search(EVERYONE, { size: 2 });
          const second = await queries.search(EVERYONE, { size: 2, after: first.next! });
          const third = await queries.search(EVERYONE, { size: 2, after: second.next! });

          // Assert
          expect(first.summaries.map(({ id }) => id)).toEqual(['TestA', 'TestB']);
          expect(second.summaries.map(({ id }) => id)).toEqual(['TestC', 'TestD']);
          expect(third.summaries.map(({ id }) => id)).toEqual(['TestE']);
          expect(third.next).toBeUndefined();
        });

        it('should give no next page when the last one is full', async () => {
          // Arrange
          const queries = await five();

          // Act
          const { next } = await queries.search(EVERYONE, { size: 5 });

          // Assert
          expect(next).toBeUndefined();
        });

        it('should go on after the page before even if the dilemma it ended with has gone', async () => {
          // Arrange
          const { repository, queries } = await create();
          for (const id of ['TestA', 'TestB', 'TestC', 'TestD']) {
            await repository.save(catalogDilemma(id));
          }
          const first = await queries.search(EVERYONE, { size: 2 });
          const gone = catalogDilemma('TestB');
          gone.withdraw();
          await repository.save(gone);

          // Act
          const second = await queries.search(EVERYONE, { size: 2, after: first.next! });

          // Assert
          expect(second.summaries.map(({ id }) => id)).toEqual(['TestC', 'TestD']);
        });

        it('should throw InvalidPageError for a page of a search with a text asked without one, or the other way round', async () => {
          // Arrange
          const queries = await five();
          const withText = { ...EVERYONE, text: 'TextOf' };
          const { next: withoutTextNext } = await queries.search(EVERYONE, { size: 2 });
          const { next: withTextNext } = await queries.search(withText, { size: 2 });

          // Act & Assert
          await expect(
            queries.search(withText, { size: 2, after: withoutTextNext! }),
          ).rejects.toThrow(InvalidPageError);
          await expect(queries.search(EVERYONE, { size: 2, after: withTextNext! })).rejects.toThrow(
            InvalidPageError,
          );
        });

        it('should throw InvalidPageError for a page that does not come from a search', async () => {
          // Arrange
          const queries = await five();

          // Act & Assert
          await expect(queries.search(EVERYONE, { size: 2, after: 'made up' })).rejects.toThrow(
            InvalidPageError,
          );
        });
      });
    });

    describe('candidatesOf', () => {
      it('should give every public dilemma that matches, when asked for as many', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemmaB'),
          catalogDilemma('TestDilemmaA'),
          catalogDilemma('TestLoyaltyDilemma', { category: 'loyalty' }),
          catalogDilemma('TestAdultDilemma', { minimumAge: 18 }),
          catalogDilemma('TestNewDilemma', { status: 'in-exploration' }),
          catalogDilemma('TestPrivateDilemma', { visibility: 'private' }),
        );

        // Act
        const found = await idsOf(queries, { ...EVERYONE, categories: ['honesty'] });

        // Assert
        expect(found).toEqual(['TestDilemmaA', 'TestDilemmaB']);
      });

      it('should leave out the compromising dilemmas unless they are included', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestCompromisingDilemma', { compromising: true }),
        );

        // Act
        const without = await idsOf(queries, EVERYONE);
        const included = await idsOf(queries, { ...EVERYONE, includeCompromising: true });

        // Assert
        expect(without).toEqual(['TestDilemma']);
        expect(included).toEqual(['TestCompromisingDilemma', 'TestDilemma']);
      });

      it('should leave out a translation whose original is compromising now, though it translates an earlier version', async () => {
        // Arrange
        const queries = await saved(...compromisingWithAnOutdatedTranslation());

        // Act
        const found = await idsOf(queries, { ...EVERYONE, language: 'en' });

        // Assert
        expect(found).toEqual([]);
      });

      it('should classify each dilemma at its current version', async () => {
        // Arrange
        const queries = await saved(revised(), catalogDilemma('TestOther'));

        // Act
        const found = await queries.candidatesOf({ ...EVERYONE, ...A_GAME, maximumMinimumAge: 18 });

        // Assert
        expect(found.toSorted((one, other) => one.id.localeCompare(other.id))).toEqual([
          {
            id: 'TestDilemmaId',
            type: 'game-theory',
            scale: 'extreme',
            minimumAge: 18,
            hasGap: true,
          },
          { id: 'TestOther', type: 'standard', scale: 'everyday', minimumAge: 16, hasGap: false },
        ]);
      });

      it('should give only the dilemmas in the language given, at their current version', async () => {
        // Arrange
        const queries = await saved(threeOptions(), revised(), translation());

        // Act
        const english = await idsOf(queries, { ...EVERYONE, language: 'en' });
        const spanishHonesty = await idsOf(queries, {
          ...EVERYONE,
          maximumMinimumAge: 18,
          language: 'es',
          categories: ['honesty'],
        });

        // Assert
        expect(english).toEqual(['TestTranslationId']);
        expect(spanishHonesty).toEqual([]);
      });

      it('should draw no more than asked for', async () => {
        // Arrange
        const queries = await saved(...tenDilemmas());

        // Act
        const found = await idsOf(queries, { ...EVERYONE, count: 3 });

        // Assert
        expect(found).toHaveLength(3);
      });

      it('should draw those played by fewer players first, and those nobody played before any', async () => {
        // Arrange: two players played the first seven, one the eighth, and nobody the last two.
        const queries = await saved(...tenDilemmas());
        const playedBy = TEN_IDS.slice(0, 8).map((dilemmaId, index) => ({
          dilemmaId,
          players: index < 7 ? 2 : 1,
        }));

        // Act
        const unplayed = await idsOf(queries, { ...EVERYONE, count: 2, playedBy });
        const fewest = await idsOf(queries, { ...EVERYONE, count: 3, playedBy });
        const more = await idsOf(queries, { ...EVERYONE, count: 4, playedBy });

        // Assert
        expect(unplayed).toEqual(TEN_IDS.slice(8));
        expect(fewest).toEqual(TEN_IDS.slice(7));
        expect(more).toHaveLength(4);
        expect(more).toEqual(expect.arrayContaining(TEN_IDS.slice(7)));
      });

      it('should draw only the dilemmas for adults when asked for those', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestAdultDilemma', { minimumAge: 18 }),
        );

        // Act
        const found = await idsOf(queries, {
          ...EVERYONE,
          maximumMinimumAge: 18,
          content: { age: 'adults-only', compromising: 'any' },
        });

        // Assert
        expect(found).toEqual(['TestAdultDilemma']);
      });

      it('should draw only the compromising dilemmas when asked for those', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestCompromisingDilemma', { compromising: true }),
        );

        // Act
        const found = await idsOf(queries, {
          ...EVERYONE,
          includeCompromising: true,
          content: { age: 'any', compromising: 'yes' },
        });

        // Assert
        expect(found).toEqual(['TestCompromisingDilemma']);
      });

      it('should draw only the dilemmas both for adults and compromising when asked for both', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestAdultDilemma', { minimumAge: 18 }),
          catalogDilemma('TestCompromisingDilemma', { compromising: true }),
          catalogDilemma('TestAdultCompromisingDilemma', { minimumAge: 18, compromising: true }),
        );

        // Act
        const found = await idsOf(queries, {
          ...EVERYONE,
          maximumMinimumAge: 18,
          includeCompromising: true,
          content: { age: 'adults-only', compromising: 'yes' },
        });

        // Assert
        expect(found).toEqual(['TestAdultCompromisingDilemma']);
      });

      it('should draw only the dilemmas from 16 that are not compromising when asked for those', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestAdultDilemma', { minimumAge: 18 }),
          catalogDilemma('TestCompromisingDilemma', { compromising: true }),
        );

        // Act
        const found = await idsOf(queries, {
          ...EVERYONE,
          maximumMinimumAge: 18,
          includeCompromising: true,
          content: { age: 'from-16', compromising: 'no' },
        });

        // Assert
        expect(found).toEqual(['TestDilemma']);
      });

      it('should never draw a dilemma excluded', async () => {
        // Arrange
        const queries = await saved(...tenDilemmas());

        // Act
        const found = await idsOf(queries, { ...EVERYONE, excludedIds: TEN_IDS.slice(0, 8) });

        // Assert
        expect(found).toEqual(TEN_IDS.slice(8));
      });

      it('should leave out the dilemmas with the gap unless they are included', async () => {
        // Arrange
        const queries = await saved(
          catalogDilemma('TestDilemma'),
          catalogDilemma('TestGapDilemma', { text: `TestText about ${GAP_MARKER}` }),
        );

        // Act
        const without = await idsOf(queries, { ...EVERYONE, includeGap: false });
        const included = await idsOf(queries, EVERYONE);

        // Assert
        expect(without).toEqual(['TestDilemma']);
        expect(included).toEqual(['TestDilemma', 'TestGapDilemma']);
      });

      it('should draw different dilemmas each time', async () => {
        // Arrange
        const queries = await saved(...tenDilemmas());
        const drawn = new Set<string>();

        // Act
        for (let draw = 0; draw < 30; draw += 1) {
          const [id] = await idsOf(queries, { ...EVERYONE, count: 1 });
          drawn.add(id!);
        }

        // Assert
        expect(drawn.size).toBeGreaterThan(1);
      });
    });
  });
}
