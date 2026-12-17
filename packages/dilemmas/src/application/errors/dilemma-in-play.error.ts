/** A game of an open room plays the dilemma, or a translation of it, and reads it until the room closes. */
export class DilemmaInPlayError extends Error {
  readonly dilemmaId: string;

  constructor(dilemmaId: string) {
    super(`a game of an open room plays dilemma ${dilemmaId}`);
    this.name = 'DilemmaInPlayError';
    this.dilemmaId = dilemmaId;
  }
}
