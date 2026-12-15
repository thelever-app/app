export class WorldAlreadyPredictedError extends Error {
  constructor(day: string, ambience: string) {
    super(`this identity already predicted the world of the ${ambience} daily dilemma of ${day}`);
    this.name = 'WorldAlreadyPredictedError';
  }
}
