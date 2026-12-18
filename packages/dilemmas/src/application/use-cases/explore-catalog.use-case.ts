import type { Category } from '../../domain/vos/category.vo.ts';
import { LanguageVO } from '../../domain/vos/language.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { Rating } from '../../domain/vos/rating.vo.ts';
import { numberOf } from '../catalog-number.ts';
import { InvalidPageError } from '../errors/invalid-page.error.ts';
import type {
  DilemmaCriteria,
  DilemmaQueries,
  DilemmaSummary,
} from '../ports/dilemma-queries.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';

/** How many dilemmas each read of the search brings, until it has them all. */
const READ_SIZE = 500;

/** Where a dilemma goes in the order of the catalog: the lowest first, compared part by part. */
type SortKey = readonly (number | string)[];

function compareKeys(a: SortKey, b: SortKey): number {
  for (const [index, part] of a.entries()) {
    const other = b[index]!;
    if (part < other) return -1;
    if (part > other) return 1;
  }
  return 0;
}

/**
 * The `next` of a page: where its last dilemma went in the order, so the next page starts after
 * that place even if the dilemma has moved or left the list since.
 */
function pageAfter(key: SortKey): string {
  return JSON.stringify(key);
}

/** The place a `next` says; InvalidPageError if it says none. */
function keyOfPage(next: string): SortKey {
  try {
    const key: unknown = JSON.parse(next);
    if (
      Array.isArray(key) &&
      key.length > 0 &&
      key.every((part) => typeof part === 'number' || typeof part === 'string')
    ) {
      return key as SortKey;
    }
  } catch {
    // Not a place of the catalog.
  }
  throw new InvalidPageError(next);
}

export interface ExploreCatalogInput {
  /** Who explores, if they have an identity: their own dilemmas and their likes are marked. */
  readonly identity?: string;
  /** The language of the dilemmas shown. */
  readonly language: string;
  /** Someone under 18 never sees the dilemmas for adults. */
  readonly underEighteen: boolean;
  /**
   * The best rated dilemmas of the general catalog, and then by their number; or those in
   * exploration, the newest first.
   */
  readonly order: 'best' | 'newest';
  /** What the player typed, looked for in the text and the tags as DilemmaCriteria says. */
  readonly text?: string;
  /** Any of them; without it, every category. */
  readonly categories?: readonly Category[];
  /** How many dilemmas the page has at most. */
  readonly size: number;
  /** The `next` of the page before; none for the first page. */
  readonly after?: string;
}

/** What a row of the catalog shows of a dilemma, at its current version: never its options. */
export interface CatalogRow {
  readonly dilemmaId: string;
  /** What a link to it carries: its detail, playing it and voting it alone. */
  readonly publicId: string;
  /** The dilemma it translates, itself if it is an original: where its creator manages it. */
  readonly originalId: string;
  readonly text: string;
  readonly category: Category;
  readonly tags: readonly string[];
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  readonly hasGap: boolean;
  readonly optionCount: number;
  /** Whether the player who explores created it, or its original. */
  readonly own: boolean;
  /** Where the player who explores liked it; null if they did not. */
  readonly liked: 'game' | 'catalog' | null;
}

export interface ExploreCatalogOutput {
  readonly dilemmas: readonly CatalogRow[];
  /** How many dilemmas match, in every page. */
  readonly total: number;
  /** How many categories those dilemmas are of. */
  readonly categories: number;
  /** Where the next page starts; none when this one is the last. */
  readonly next?: string;
}

/**
 * The catalog a player explores, in pages: the public dilemmas in a language that match what they
 * searched, compromising ones included, the best rated first or the newest first. A dilemma and its
 * translations share the rating, which counts the likes and the players of them all. A `next` that
 * does not come from that search throws InvalidPageError.
 */
export class ExploreCatalogUseCase {
  readonly #dilemmaQueries: DilemmaQueries;
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #played: PlayedDilemmas;

  constructor(
    dilemmaQueries: DilemmaQueries,
    dilemmaRepository: DilemmaRepository,
    played: PlayedDilemmas,
  ) {
    this.#dilemmaQueries = dilemmaQueries;
    this.#dilemmaRepository = dilemmaRepository;
    this.#played = played;
  }

  async execute(input: ExploreCatalogInput): Promise<ExploreCatalogOutput> {
    new LanguageVO(input.language);
    const criteria: DilemmaCriteria = {
      status: input.order === 'best' ? 'in-catalog' : 'in-exploration',
      maximumMinimumAge: input.underEighteen ? 16 : 18,
      includeCompromising: true,
    };
    const found = await this.#all({
      ...criteria,
      language: input.language,
      ...(input.text !== undefined && { text: input.text }),
      ...(input.categories !== undefined && { categories: input.categories }),
    });
    const keyOf =
      input.order === 'best'
        ? await this.#bestRatedKeys(found, criteria)
        : ({ id, createdAt }: DilemmaSummary): SortKey => [-createdAt.getTime(), id];
    const ordered = found
      .map((summary) => ({ summary, key: keyOf(summary) }))
      .sort((a, b) => compareKeys(a.key, b.key));

    const after = input.after === undefined ? undefined : keyOfPage(input.after);
    const start =
      after === undefined ? 0 : ordered.findIndex(({ key }) => compareKeys(key, after) > 0);
    const page = start === -1 ? [] : ordered.slice(start, start + input.size);
    const [own, liked] = await this.#marksFor(input.identity);
    const last = page.at(-1);
    return {
      dilemmas: page.map(({ summary }) => ({
        dilemmaId: summary.id,
        publicId: summary.publicId,
        originalId: summary.originalId,
        text: summary.text,
        category: summary.category,
        tags: summary.tags,
        minimumAge: summary.minimumAge,
        compromising: summary.compromising,
        hasGap: summary.hasGap,
        optionCount: summary.optionCount,
        own: own.has(summary.originalId),
        liked: liked.get(summary.id) ?? null,
      })),
      total: ordered.length,
      categories: new Set(ordered.map(({ summary }) => summary.category)).size,
      ...(last && start + input.size < ordered.length && { next: pageAfter(last.key) }),
    };
  }

  /** Every dilemma that matches, reading the search page after page. */
  async #all(criteria: DilemmaCriteria): Promise<DilemmaSummary[]> {
    const all: DilemmaSummary[] = [];
    let after: string | undefined;
    do {
      const { summaries, next } = await this.#dilemmaQueries.search(criteria, {
        size: READ_SIZE,
        ...(after !== undefined && { after }),
      });
      all.push(...summaries);
      after = next;
    } while (after !== undefined);
    return all;
  }

  /**
   * Where each one goes among the best rated: by the rating of their family in every language, the
   * best first; then by their number, then by id.
   */
  async #bestRatedKeys(
    found: readonly DilemmaSummary[],
    criteria: DilemmaCriteria,
  ): Promise<(summary: DilemmaSummary) => SortKey> {
    const originals = new Set(found.map(({ originalId }) => originalId));
    const family = (await this.#all(criteria)).filter(({ originalId }) =>
      originals.has(originalId),
    );
    const counts = await this.#played.likesAndAnswersOf([
      ...new Set([...found, ...family].map(({ id }) => id)),
    ]);
    const originalOf = new Map([...found, ...family].map(({ id, originalId }) => [id, originalId]));
    const sums = new Map<string, { gameLikes: number; catalogLikes: number; players: number }>();
    for (const { dilemmaId, gameLikes, catalogLikes, answers } of counts) {
      const originalId = originalOf.get(dilemmaId)!;
      const sum = sums.get(originalId) ?? { gameLikes: 0, catalogLikes: 0, players: 0 };
      sums.set(originalId, {
        gameLikes: sum.gameLikes + gameLikes,
        catalogLikes: sum.catalogLikes + catalogLikes,
        players: sum.players + answers,
      });
    }
    const ratingOf = new Map(
      [...sums].map(([originalId, sum]) => [originalId, Rating.of(sum).value]),
    );
    const rating = ({ originalId }: DilemmaSummary) => ratingOf.get(originalId) ?? 0;
    const number = ({ id }: DilemmaSummary) => numberOf(id) ?? Number.MAX_SAFE_INTEGER;
    return (summary) => [-rating(summary), number(summary), summary.id];
  }

  /** The originals the player created and where they liked each dilemma; nothing without an identity. */
  async #marksFor(
    identity: string | undefined,
  ): Promise<[ReadonlySet<string>, ReadonlyMap<string, 'game' | 'catalog'>]> {
    if (identity === undefined) return [new Set(), new Map()];
    const [created, likes] = await Promise.all([
      this.#dilemmaRepository.findCreatedBy(identity),
      this.#played.likesOf(identity),
    ]);
    return [
      new Set(created.map(({ id }) => id)),
      new Map(likes.map(({ dilemmaId, givenIn }) => [dilemmaId, givenIn])),
    ];
  }
}
