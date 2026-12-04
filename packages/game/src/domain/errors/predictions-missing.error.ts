/** A member of a league predicts the vote of each other member who plays that day. */
export class PredictionsMissingError extends Error {
  constructor(memberIds: readonly string[]) {
    super(`the vote of ${memberIds.join(', ')} is not predicted`);
    this.name = 'PredictionsMissingError';
  }
}
