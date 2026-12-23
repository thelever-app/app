export class NotADilemmaOfAPlayerError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} is not an original dilemma of a player`);
    this.name = 'NotADilemmaOfAPlayerError';
  }
}
