export class DilemmaNotLikeableError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} cannot be liked from the catalog`);
    this.name = 'DilemmaNotLikeableError';
  }
}
