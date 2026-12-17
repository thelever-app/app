export class InvalidRatingError extends Error {
  constructor(rating: number) {
    super(`the rating ${rating} is not one of the five faces, from 1 to 5`);
    this.name = 'InvalidRatingError';
  }
}
