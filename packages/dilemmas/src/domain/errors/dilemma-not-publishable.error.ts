/** Only a private dilemma in play may be published, and one that came back from there, once edited. */
export class DilemmaNotPublishableError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} cannot be published now`);
    this.name = 'DilemmaNotPublishableError';
  }
}
