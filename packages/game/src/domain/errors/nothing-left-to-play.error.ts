export class NothingLeftToPlayError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} has no dilemma left to answer`);
    this.name = 'NothingLeftToPlayError';
  }
}
