export class SittingOutError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} sits out: they play again before answering`);
    this.name = 'SittingOutError';
  }
}
