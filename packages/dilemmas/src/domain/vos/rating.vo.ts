import { InvalidRatingCountError } from '../errors/invalid-rating-count.error.ts';

/** What a like given in the reveal of a game weighs. */
export const GAME_LIKE_WEIGHT = 1;

/** What a like given from the catalog weighs: less than one given after playing. */
export const CATALOG_LIKE_WEIGHT = 0.5;

/** The normal quantile of a confidence of 95 %. */
export const CONFIDENCE_QUANTILE = 1.96;

/** The likes a dilemma has, where they were given, and the players who have played it. */
export interface RatingCounts {
  readonly gameLikes: number;
  readonly catalogLikes: number;
  /** Their answers in games: each one, a player who played it. */
  readonly players: number;
}

/**
 * How well the players value a dilemma (glossary, «Valoración»): the lower bound of Wilson at 95 %
 * of the share of weighted likes among the players who have played it, at most 1, since likes
 * from the catalog may come from people who did not play it; 0 when nobody has played it or liked it.
 */
export class Rating {
  readonly value: number;

  private constructor(value: number) {
    this.value = value;
  }

  static of({ gameLikes, catalogLikes, players }: RatingCounts): Rating {
    for (const count of [gameLikes, catalogLikes, players]) {
      if (!Number.isInteger(count) || count < 0) throw new InvalidRatingCountError(count);
    }
    const weighted = gameLikes * GAME_LIKE_WEIGHT + catalogLikes * CATALOG_LIKE_WEIGHT;
    // Exactly 0 without likes too, where rounding would put some above and some below the unplayed.
    if (players === 0 || weighted === 0) return new Rating(0);
    const share = Math.min(weighted / players, 1);
    const z2 = CONFIDENCE_QUANTILE * CONFIDENCE_QUANTILE;
    const centre = share + z2 / (2 * players);
    const margin =
      CONFIDENCE_QUANTILE *
      Math.sqrt((share * (1 - share)) / players + z2 / (4 * players * players));
    return new Rating((centre - margin) / (1 + z2 / players));
  }
}
