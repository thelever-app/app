import { describe, expect, it } from 'vitest';
import { InvalidPageError } from '../../application/errors/invalid-page.error.ts';
import type {
  CatalogCriteria,
  CatalogQueries,
} from '../../application/ports/catalog-queries.port.ts';
import type { DilemmaRepository } from '../../application/ports/dilemma-repository.port.ts';
import type { LikesAndAnswers } from '../../application/ports/played-dilemmas.port.ts';
import { Dilemma, type DilemmaStatus } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';

interface Facts {
  readonly language?: string;
  readonly status?: DilemmaStatus;
  readonly visibility?: 'public' | 'private';
  readonly minimumAge?: MinimumAge;
  readonly compromising?: boolean;
  readonly category?: Category;
  readonly text?: string;
  /** The original it translates, at its first version. */
  readonly translationOf?: string;
}

/** A dilemma of two options: public, in Spanish and in the catalog unless given. */
function dilemma(id: string, facts: Facts = {}): Dilemma {
  return Dilemma.restore({
    id,
    publicId: `${id}PublicId`,
    language: facts.language ?? 'es',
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
      tags: ['testtag'],
      minimumAge: facts.minimumAge ?? 16,
      type: 'standard',
      compromising: facts.compromising ?? false,
      scale: 'everyday',
      fixedOrder: false,
      status: facts.status ?? 'in-catalog',
      ...(facts.translationOf && {
        translationOf: { dilemmaId: facts.translationOf, version: 1 },
        translation: 'automatic' as const,
      }),
    },
  });
}

const BEST: CatalogCriteria = {
  status: 'in-catalog',
  language: 'es',
  maximumMinimumAge: 18,
  order: 'best',
};
const NEWEST: CatalogCriteria = { ...BEST, order: 'newest' };
const ALL = { size: 100 };

/** What the catalog reads, and how a test gives a dilemma its likes and answers, once each. */
export interface CatalogUnderTest {
  readonly repository: DilemmaRepository;
  readonly queries: CatalogQueries;
  readonly play: (counts: LikesAndAnswers) => Promise<void>;
}

/** What every adapter of CatalogQueries must do; `create` gives one with nothing in it. */
export function describeCatalogQueriesContract(
  name: string,
  create: () => Promise<CatalogUnderTest>,
): void {
  async function saved(...dilemmas: Dilemma[]) {
    const catalog = await create();
    for (const one of dilemmas) await catalog.repository.save(one);
    return catalog;
  }

  async function idsOf(queries: CatalogQueries, criteria: CatalogCriteria): Promise<string[]> {
    return (await queries.explore(criteria, ALL)).summaries.map(({ id }) => id);
  }

  describe(`${name} (CatalogQueries contract)`, () => {
    it('should give the best rated first, a dilemma and its translations sharing the rating', async () => {
      // Arrange
      const { queries, play } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2'),
        dilemma('dlm-3'),
        dilemma('dlm-3-en', { language: 'en', translationOf: 'dlm-3' }),
      );
      await play({ dilemmaId: 'dlm-2', gameLikes: 10, catalogLikes: 0, answers: 30 });
      await play({ dilemmaId: 'dlm-3', gameLikes: 5, catalogLikes: 0, answers: 15 });
      await play({ dilemmaId: 'dlm-3-en', gameLikes: 7, catalogLikes: 0, answers: 15 });

      // Act & Assert
      expect(await idsOf(queries, BEST)).toEqual(['dlm-3', 'dlm-2', 'dlm-1']);
      expect(await idsOf(queries, { ...BEST, language: 'en' })).toEqual(['dlm-3-en']);
    });

    it('should rate a dilemma without its translations of another status, nor those for adults when asked', async () => {
      // Arrange
      const { queries, play } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2'),
        dilemma('dlm-2-en', { language: 'en', translationOf: 'dlm-2', status: 'withdrawn' }),
        dilemma('dlm-3'),
        dilemma('dlm-3-en', { language: 'en', translationOf: 'dlm-3', minimumAge: 18 }),
      );
      await play({ dilemmaId: 'dlm-1', gameLikes: 5, catalogLikes: 0, answers: 20 });
      await play({ dilemmaId: 'dlm-2-en', gameLikes: 20, catalogLikes: 0, answers: 20 });
      await play({ dilemmaId: 'dlm-3-en', gameLikes: 20, catalogLikes: 0, answers: 20 });

      // Act & Assert
      expect(await idsOf(queries, BEST)).toEqual(['dlm-3', 'dlm-1', 'dlm-2']);
      expect(await idsOf(queries, { ...BEST, maximumMinimumAge: 16 })).toEqual([
        'dlm-1',
        'dlm-2',
        'dlm-3',
      ]);
    });

    it('should weigh less the likes from the catalog, and count none without players', async () => {
      // Arrange
      const { queries, play } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2'),
        dilemma('dlm-3'),
        dilemma('dlm-4'),
      );
      await play({ dilemmaId: 'dlm-2', gameLikes: 0, catalogLikes: 9, answers: 0 });
      await play({ dilemmaId: 'dlm-3', gameLikes: 0, catalogLikes: 6, answers: 20 });
      await play({ dilemmaId: 'dlm-4', gameLikes: 6, catalogLikes: 0, answers: 20 });

      // Act & Assert
      expect(await idsOf(queries, BEST)).toEqual(['dlm-4', 'dlm-3', 'dlm-1', 'dlm-2']);
    });

    it('should take a share of at most 1 when the likes from the catalog outnumber the players', async () => {
      // Arrange
      const { queries, play } = await saved(dilemma('dlm-1'), dilemma('dlm-2'));
      await play({ dilemmaId: 'dlm-1', gameLikes: 2, catalogLikes: 0, answers: 2 });
      await play({ dilemmaId: 'dlm-2', gameLikes: 1, catalogLikes: 6, answers: 2 });

      // Act & Assert
      expect(await idsOf(queries, BEST)).toEqual(['dlm-1', 'dlm-2']);
    });

    it('should put by number those with the same rating, played or not, and last those without a number', async () => {
      // Arrange
      const { queries, play } = await saved(
        dilemma('TestOfAPlayer'),
        dilemma('dlm-10'),
        dilemma('dlm-9'),
        dilemma('dlm-8'),
        dilemma('dlm-7'),
      );
      // Played by numbers of players whose lower bound of 0 rounds to a little less and a little more.
      await play({ dilemmaId: 'dlm-7', gameLikes: 0, catalogLikes: 0, answers: 5 });
      await play({ dilemmaId: 'dlm-10', gameLikes: 0, catalogLikes: 0, answers: 11 });

      // Act & Assert
      expect(await idsOf(queries, BEST)).toEqual([
        'dlm-7',
        'dlm-8',
        'dlm-9',
        'dlm-10',
        'TestOfAPlayer',
      ]);
    });

    it('should give the last created first in the newest', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2'),
        dilemma('dlm-3', { status: 'in-exploration' }),
      );

      // Act & Assert
      expect(await idsOf(queries, NEWEST)).toEqual(['dlm-2', 'dlm-1']);
    });

    it('should show each dilemma as the lists do, compromising ones included', async () => {
      // Arrange
      const { queries } = await saved(dilemma('dlm-1', { compromising: true, minimumAge: 18 }));

      // Act
      const { summaries } = await queries.explore(BEST, ALL);

      // Assert
      expect(summaries).toEqual([
        {
          id: 'dlm-1',
          publicId: 'dlm-1PublicId',
          originalId: 'dlm-1',
          createdAt: expect.any(Date),
          version: 1,
          text: 'TextOfdlm-1',
          minimumAge: 18,
          category: 'honesty',
          tags: ['testtag'],
          optionCount: 2,
          compromising: true,
          type: 'standard',
          scale: 'everyday',
          hasGap: false,
        },
      ]);
    });

    it('should leave out the private ones, those with another status or language, and those for adults when asked', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2', { visibility: 'private' }),
        dilemma('dlm-3', { status: 'withdrawn' }),
        dilemma('dlm-4', { language: 'en' }),
        dilemma('dlm-5', { minimumAge: 18 }),
      );

      // Act & Assert
      expect(await idsOf(queries, { ...BEST, maximumMinimumAge: 16 })).toEqual(['dlm-1']);
    });

    it('should give those of the categories and the text searched, in the same order', async () => {
      // Arrange
      const { queries, play } = await saved(
        dilemma('dlm-1', { category: 'loyalty', text: 'Tu hermano te pide' }),
        dilemma('dlm-2', { category: 'loyalty', text: 'hermano' }),
        dilemma('dlm-3', { category: 'loyalty', text: 'Tu hermana mayor y tu hermano' }),
        dilemma('dlm-4', { text: 'Tu hermano te pide' }),
        dilemma('dlm-5', { category: 'loyalty' }),
      );
      await play({ dilemmaId: 'dlm-3', gameLikes: 9, catalogLikes: 0, answers: 10 });
      const searched: CatalogCriteria = { ...BEST, categories: ['loyalty'], text: ' hermano ' };

      // Act & Assert
      expect(await idsOf(queries, searched)).toEqual(['dlm-3', 'dlm-1', 'dlm-2']);
      expect(await idsOf(queries, { ...BEST, categories: [] })).toEqual([]);
    });

    it('should give only those from 16 or only those for adults, as asked', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2', { minimumAge: 18 }),
        dilemma('dlm-3', { minimumAge: 18, compromising: true }),
      );
      const ofAge = (age: 'any' | 'from-16' | 'adults-only'): CatalogCriteria => ({
        ...BEST,
        content: { age, compromising: 'any' },
      });

      // Act & Assert
      expect(await idsOf(queries, ofAge('any'))).toEqual(['dlm-1', 'dlm-2', 'dlm-3']);
      expect(await idsOf(queries, ofAge('from-16'))).toEqual(['dlm-1']);
      expect(await idsOf(queries, ofAge('adults-only'))).toEqual(['dlm-2', 'dlm-3']);
      expect(await idsOf(queries, { ...ofAge('adults-only'), maximumMinimumAge: 16 })).toEqual([]);
    });

    it('should leave out the compromising ones or give only them, as their original is now', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2', { compromising: true }),
        dilemma('dlm-3', { language: 'en', compromising: true }),
        dilemma('dlm-3-es', { translationOf: 'dlm-3' }),
      );
      const compromising = (asked: 'any' | 'no' | 'yes'): CatalogCriteria => ({
        ...BEST,
        content: { age: 'any', compromising: asked },
      });

      // Act & Assert
      expect(await idsOf(queries, compromising('any'))).toEqual(['dlm-1', 'dlm-2', 'dlm-3-es']);
      expect(await idsOf(queries, compromising('no'))).toEqual(['dlm-1']);
      expect(await idsOf(queries, compromising('yes'))).toEqual(['dlm-2', 'dlm-3-es']);
    });

    it('should leave out those played, in any of their languages and whatever became of them', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2'),
        dilemma('dlm-3'),
        dilemma('dlm-3-en', { language: 'en', translationOf: 'dlm-3', status: 'withdrawn' }),
        dilemma('dlm-4', { language: 'en' }),
        dilemma('dlm-4-es', { translationOf: 'dlm-4' }),
        dilemma('dlm-4-fr', { language: 'fr', translationOf: 'dlm-4' }),
      );
      const unplayed = (...playedIds: string[]): CatalogCriteria => ({ ...BEST, playedIds });

      // Act & Assert
      expect(await idsOf(queries, unplayed())).toEqual(['dlm-1', 'dlm-2', 'dlm-3', 'dlm-4-es']);
      expect(await idsOf(queries, unplayed('dlm-1', 'TestUnknown'))).toEqual([
        'dlm-2',
        'dlm-3',
        'dlm-4-es',
      ]);
      expect(await idsOf(queries, unplayed('dlm-3-en', 'dlm-4-fr'))).toEqual(['dlm-1', 'dlm-2']);
      expect(await idsOf(queries, { ...unplayed('dlm-4-es'), language: 'en' })).toEqual([]);
    });

    it('should count only those that match every filter, and page them in both orders', async () => {
      // Arrange
      const { queries } = await saved(
        dilemma('dlm-1', { category: 'loyalty' }),
        dilemma('dlm-2', { category: 'justice' }),
        dilemma('dlm-3', { category: 'loyalty', compromising: true }),
        dilemma('dlm-4', { category: 'loyalty', minimumAge: 18 }),
        dilemma('dlm-5', { category: 'loyalty' }),
        dilemma('dlm-6'),
      );
      const filtered = {
        categories: ['loyalty', 'justice'],
        content: { age: 'from-16', compromising: 'no' },
        playedIds: ['dlm-5'],
      } as const;

      for (const [order, ids] of [
        [BEST, ['dlm-1', 'dlm-2']],
        [NEWEST, ['dlm-2', 'dlm-1']],
      ] as const) {
        // Act
        const first = await queries.explore({ ...order, ...filtered }, { size: 1 });
        const second = await queries.explore(
          { ...order, ...filtered },
          { size: 1, after: first.next! },
        );

        // Assert
        expect([...first.summaries, ...second.summaries].map(({ id }) => id)).toEqual(ids);
        expect(first).toMatchObject({ total: 2, categories: 2 });
        expect(second.next).toBeUndefined();
      }
    });

    it('should say in every page how many match and of how many categories, even in an empty one', async () => {
      // Arrange
      const { queries, repository } = await saved(
        dilemma('dlm-1'),
        dilemma('dlm-2', { category: 'loyalty' }),
        dilemma('dlm-3', { category: 'loyalty' }),
      );

      // Act
      const first = await queries.explore(BEST, { size: 2 });
      await repository.save(dilemma('dlm-3', { status: 'withdrawn' }));
      const second = await queries.explore(BEST, { size: 2, after: first.next! });

      // Assert
      expect(first).toMatchObject({ total: 3, categories: 2 });
      expect(second).toEqual({ summaries: [], total: 2, categories: 2 });
    });

    it.each([
      ['best', BEST],
      ['newest', NEWEST],
    ])(
      'should give the %s in pages, each after where the one before ended',
      async (_order, criteria) => {
        // Arrange
        const { status } = criteria;
        const ids = ['dlm-1', 'dlm-2', 'dlm-3', 'dlm-4', 'dlm-5'];
        const { queries, play } = await saved(...ids.map((id) => dilemma(id, { status })));
        await play({ dilemmaId: 'dlm-4', gameLikes: 1, catalogLikes: 1, answers: 3 });
        await play({ dilemmaId: 'dlm-2', gameLikes: 1, catalogLikes: 0, answers: 7 });
        const whole = await idsOf(queries, criteria);

        // Act
        const pages: string[][] = [];
        let after: string | undefined;
        do {
          const page = await queries.explore(criteria, { size: 2, ...(after && { after }) });
          pages.push(page.summaries.map(({ id }) => id));
          after = page.next;
        } while (after !== undefined && pages.length < 5);

        // Assert
        expect(pages.map(({ length }) => length)).toEqual([2, 2, 1]);
        expect(pages.flat()).toEqual(whole);
      },
    );

    it('should go on after the place where the page before ended, though that dilemma moved', async () => {
      // Arrange
      const { queries, play } = await saved(dilemma('dlm-1'), dilemma('dlm-2'), dilemma('dlm-3'));
      const first = await queries.explore(BEST, { size: 2 });
      await play({ dilemmaId: 'dlm-2', gameLikes: 10, catalogLikes: 0, answers: 10 });

      // Act
      const second = await queries.explore(BEST, { size: 2, after: first.next! });

      // Assert
      expect(second.summaries.map(({ id }) => id)).toEqual(['dlm-3']);
      expect(second.next).toBeUndefined();
    });

    it('should go on in the newest after a place without a number', async () => {
      // Arrange
      const { queries } = await saved(dilemma('dlm-1'), dilemma('dlm-2'), dilemma('dlm-3'));
      const { summaries } = await queries.explore(NEWEST, { size: 1 });
      const [last] = summaries;

      // Act
      const after = JSON.stringify([-last!.createdAt.getTime(), last!.id]);
      const next = await queries.explore(NEWEST, { size: 2, after });

      // Assert
      expect(next.summaries.map(({ id }) => id)).toEqual(['dlm-2', 'dlm-1']);
    });

    it.each([
      'TestNotAPlace',
      '[]',
      '["a",1,"dlm-1"]',
      '{"id":"dlm-1"}',
      String.raw`[0,0,"\u0000"]`,
    ])('should throw InvalidPageError for %s, which is not a place', async (after) => {
      // Arrange
      const { queries } = await create();

      // Act & Assert
      await expect(queries.explore(BEST, { size: 2, after })).rejects.toThrow(InvalidPageError);
    });
  });
}
