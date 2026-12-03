export class NotTheSenderError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} did not send the game: only the sender manages it`);
    this.name = 'NotTheSenderError';
  }
}
