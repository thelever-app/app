import { InvalidRatingError } from '../errors/invalid-rating.error.ts';
import { RatingMissingError } from '../errors/rating-missing.error.ts';

/** One of the five faces, from 1, very bad, to 5, very good. */
export class RatingVO {
  static readonly #LOWEST = 1;
  static readonly #HIGHEST = 5;

  readonly value: number;

  constructor(value: number | null) {
    if (value === null) throw new RatingMissingError();
    if (!Number.isInteger(value) || value < RatingVO.#LOWEST || value > RatingVO.#HIGHEST) {
      throw new InvalidRatingError(value);
    }
    this.value = value;
  }
}
