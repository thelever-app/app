export class ClosesTheSentGameError extends Error {
  constructor(memberId: string) {
    super(`nobody else is missing: to stop waiting for member ${memberId} closes the game`);
    this.name = 'ClosesTheSentGameError';
  }
}
