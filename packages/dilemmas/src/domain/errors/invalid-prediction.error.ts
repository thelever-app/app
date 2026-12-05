export class InvalidPredictionError extends Error {
  constructor(why: string) {
    super(`a prediction of the world ${why}`);
    this.name = 'InvalidPredictionError';
  }
}
