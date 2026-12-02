export class SentGameNotFoundError extends Error {
  constructor(sentGameId: string) {
    super(`sent game ${sentGameId} does not exist`);
    this.name = 'SentGameNotFoundError';
  }
}
