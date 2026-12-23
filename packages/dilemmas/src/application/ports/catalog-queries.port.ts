import type { DilemmaStatus } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import type { DilemmaContent, DilemmaSummary, PageRequest } from './dilemma-queries.port.ts';

/**
 * Which public dilemmas of a language the catalog shows, at their current version, compromising
 * ones included unless `content` says otherwise, and in which order.
 */
export interface CatalogCriteria {
  readonly status: DilemmaStatus;
  readonly language: string;
  /** 16 leaves out the dilemmas for adults. */
  readonly maximumMinimumAge: MinimumAge;
  /** What a player typed, which filters as DilemmaCriteria says, but does not change the order. */
  readonly text?: string;
  /** Any of them; an empty list finds nothing, and without it every category is searched. */
  readonly categories?: readonly Category[];
  /** Within the maximum minimum age, which it never widens; without it, any. */
  readonly content?: DilemmaContent;
  /** Dilemmas the player played: left out in every language, those their original has or had. */
  readonly playedIds?: readonly string[];
  /**
   * `best`: by the rating of each dilemma, which counts the likes and the players of it and its
   * translations in every language, the best first; then by its number of the curated catalog, those
   * without one last; then by id. `newest`: the last created first, then by id.
   */
  readonly order: 'best' | 'newest';
}

export interface CatalogPage {
  readonly summaries: readonly DilemmaSummary[];
  /** How many dilemmas match, in every page. */
  readonly total: number;
  /** How many categories those dilemmas are of. */
  readonly categories: number;
  /** Where the next page starts; none when this one is the last. */
  readonly next?: string;
}

/** The read of the catalog a player explores: the storage puts it in order, and gives only a page. */
export interface CatalogQueries {
  /**
   * A page starts right after the place where the one before ended, even if that dilemma has moved
   * or left the list since. A `next` that is not a place throws InvalidPageError.
   */
  explore(criteria: CatalogCriteria, page: PageRequest): Promise<CatalogPage>;
}
