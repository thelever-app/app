/** Feedback is given by choosing one of the five faces: without one there is nothing to keep. */
export class RatingMissingError extends Error {
  constructor() {
    super('the feedback has no rating');
    this.name = 'RatingMissingError';
  }
}
