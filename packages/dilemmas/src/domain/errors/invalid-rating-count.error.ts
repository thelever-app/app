export class InvalidRatingCountError extends Error {
  constructor(count: number) {
    super(`the likes and the players of a rating are a whole number from 0 on, not ${count}`);
    this.name = 'InvalidRatingCountError';
  }
}
