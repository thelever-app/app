/**
 * The dilemma is no longer as it was read: another command changed or deleted it before this one
 * saved it, so what this one decided no longer holds. Nothing was saved, and it can be tried again.
 */
export class DilemmaChangedMeanwhileError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} changed since it was read`);
    this.name = 'DilemmaChangedMeanwhileError';
  }
}
