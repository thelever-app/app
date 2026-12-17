export class NotAPrivateDilemmaError extends Error {
  constructor(dilemmaId: string) {
    super(`dilemma ${dilemmaId} is not a private dilemma of a player`);
    this.name = 'NotAPrivateDilemmaError';
  }
}
