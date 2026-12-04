/** A dilemma the curation team scheduled as daily dilemma that cannot be one, and why. */
export class NotADailyDilemmaError extends Error {
  constructor(dilemmaId: string, reason: string) {
    super(`dilemma ${dilemmaId} cannot be a daily dilemma: ${reason}`);
    this.name = 'NotADailyDilemmaError';
  }
}
