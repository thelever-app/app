export class TakenOutError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} was taken out by the sender: they cannot play again`);
    this.name = 'TakenOutError';
  }
}
