/** Its result shows once a sent game is closed, not before. */
export class SentGameNotClosedError extends Error {
  constructor(sentGameId: string) {
    super(`sent game ${sentGameId} is not closed yet`);
    this.name = 'SentGameNotClosedError';
  }
}
