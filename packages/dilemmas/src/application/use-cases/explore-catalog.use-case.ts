import type { Category } from '../../domain/vos/category.vo.ts';
import { LanguageVO } from '../../domain/vos/language.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import type { CatalogQueries } from '../ports/catalog-queries.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { DilemmaContent } from '../ports/dilemma-queries.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';

export interface ExploreCatalogInput {
  /** Who explores, if they have an identity: their own dilemmas and their likes are marked. */
  readonly identity?: string;
  /** The language of the dilemmas shown. */
  readonly language: string;
  /** Someone under 18 never sees the dilemmas for adults. */
  readonly underEighteen: boolean;
  /**
   * How the dilemmas of the general catalog are put in order, the same ones in both: the best rated
   * first, and then by their number; or the newest first.
   */
  readonly order: 'best' | 'newest';
  /** What the player typed, looked for in the text and the tags as DilemmaCriteria says. */
  readonly text?: string;
  /** Any of them; without it, every category. */
  readonly categories?: readonly Category[];
  /** Their minimum age and whether they are compromising; without it, any. */
  readonly content?: DilemmaContent;
  /** The dilemmas the player played, to leave them out with their translations. */
  readonly playedIds?: readonly string[];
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
 * The catalog a player explores, in pages: the dilemmas of the general catalog in a language that
 * match what they searched and the filters they put, the best rated first or the newest first. A
 * dilemma and its translations share the rating, which counts the likes and the players of them
 * all. A `next` that does not come from that search throws InvalidPageError.
 */
export class ExploreCatalogUseCase {
  readonly #catalogQueries: CatalogQueries;
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #played: PlayedDilemmas;

  constructor(
    catalogQueries: CatalogQueries,
    dilemmaRepository: DilemmaRepository,
    played: PlayedDilemmas,
  ) {
    this.#catalogQueries = catalogQueries;
    this.#dilemmaRepository = dilemmaRepository;
    this.#played = played;
  }

  async execute(input: ExploreCatalogInput): Promise<ExploreCatalogOutput> {
    new LanguageVO(input.language);
    const { summaries, total, categories, next } = await this.#catalogQueries.explore(
      {
        status: 'in-catalog',
        language: input.language,
        maximumMinimumAge: input.underEighteen ? 16 : 18,
        order: input.order,
        ...(input.text !== undefined && { text: input.text }),
        ...(input.categories !== undefined && { categories: input.categories }),
        ...(input.content !== undefined && { content: input.content }),
        ...(input.playedIds !== undefined && { playedIds: input.playedIds }),
      },
      { size: input.size, ...(input.after !== undefined && { after: input.after }) },
    );
    const [own, liked] = await this.#marksFor(input.identity);
    return {
      dilemmas: summaries.map((summary) => ({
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
      total,
      categories,
      ...(next !== undefined && { next }),
    };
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
