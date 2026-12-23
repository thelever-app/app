import { numberOf } from '../../application/catalog-number.ts';
import { type CatalogPlace, nextAfterPlace, placeOf } from '../../application/catalog-place.ts';
import type {
  CatalogCriteria,
  CatalogPage,
  CatalogQueries,
} from '../../application/ports/catalog-queries.port.ts';
import type {
  DilemmaQueries,
  DilemmaSummary,
  PageRequest,
} from '../../application/ports/dilemma-queries.port.ts';
import type { DilemmaRepository } from '../../application/ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../../application/ports/played-dilemmas.port.ts';
import { countedOf } from '../../application/public-counts.ts';
import { Rating } from '../../domain/vos/rating.vo.ts';
import { hasContent } from './in-memory-dilemma-repository.ts';

/** Every dilemma in memory, in one page. */
const ALL = { size: Number.MAX_SAFE_INTEGER } as const;

/** The catalog on the dilemmas and the likes and answers kept in memory, in the order of the database. */
export class InMemoryCatalogQueries implements CatalogQueries {
  readonly #dilemmas: DilemmaQueries & Pick<DilemmaRepository, 'findById'>;
  readonly #played: Pick<PlayedDilemmas, 'likesAndAnswersOf'>;

  constructor(
    dilemmas: DilemmaQueries & Pick<DilemmaRepository, 'findById'>,
    played: Pick<PlayedDilemmas, 'likesAndAnswersOf'>,
  ) {
    this.#dilemmas = dilemmas;
    this.#played = played;
  }

  async explore(
    { order, content, playedIds = [], ...criteria }: CatalogCriteria,
    { after, size }: PageRequest,
  ): Promise<CatalogPage> {
    const end = after === undefined ? undefined : placeOf(after);
    const { summaries } = await this.#dilemmas.search(
      { ...criteria, includeCompromising: true },
      ALL,
    );
    const played = await this.#originalsOf(playedIds);
    const placeIn = order === 'best' ? await this.#bestRated(criteria) : newest;
    const ordered = summaries
      .filter(
        (summary) => (!content || hasContent(summary, content)) && !played.has(summary.originalId),
      )
      .map((summary) => ({ summary, place: placeIn(summary) }))
      .sort((a, b) => compare(a.place, b.place));
    const rest = end ? ordered.filter(({ place }) => compare(place, end) > 0) : ordered;
    const page = rest.slice(0, size);
    const last = page.at(-1);
    return {
      summaries: page.map(({ summary }) => summary),
      total: ordered.length,
      categories: new Set(ordered.map(({ summary }) => summary.category)).size,
      ...(last && rest.length > size && { next: nextAfterPlace(last.place) }),
    };
  }

  /** The originals of those dilemmas, whatever their status: themselves if they translate none. */
  async #originalsOf(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const found = await Promise.all(ids.map((id) => this.#dilemmas.findById(id)));
    return new Set(
      found.flatMap((dilemma) => (dilemma ? [dilemma.translationOf?.dilemmaId ?? dilemma.id] : [])),
    );
  }

  async #bestRated({
    status,
    maximumMinimumAge,
  }: Pick<CatalogCriteria, 'status' | 'maximumMinimumAge'>): Promise<
    (summary: DilemmaSummary) => CatalogPlace
  > {
    const { summaries: families } = await this.#dilemmas.search(
      { status, maximumMinimumAge, includeCompromising: true },
      ALL,
    );
    const originalOf = new Map(families.map(({ id, originalId }) => [id, originalId]));
    const sums = new Map<string, { gameLikes: number; catalogLikes: number; players: number }>();
    for (const counts of await this.#played.likesAndAnswersOf(families.map(countedOf))) {
      const originalId = originalOf.get(counts.dilemmaId)!;
      const sum = sums.get(originalId) ?? { gameLikes: 0, catalogLikes: 0, players: 0 };
      sums.set(originalId, {
        gameLikes: sum.gameLikes + counts.gameLikes,
        catalogLikes: sum.catalogLikes + counts.catalogLikes,
        players: sum.players + counts.answers,
      });
    }
    return ({ id, originalId }) => {
      const sum = sums.get(originalId);
      return [sum ? -Rating.of(sum).value : 0, numberOf(id) ?? Number.MAX_SAFE_INTEGER, id];
    };
  }
}

function newest({ id, createdAt }: DilemmaSummary): CatalogPlace {
  return [-createdAt.getTime(), 0, id];
}

function compare(a: CatalogPlace, b: CatalogPlace): number {
  return a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0);
}
