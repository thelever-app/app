/** A member answers the dilemmas of a sent game in their order. */
export class DilemmaOutOfOrderError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} comes after one not answered yet`);
    this.name = 'DilemmaOutOfOrderError';
  }
}
