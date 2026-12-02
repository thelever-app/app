/** A sent game takes no answers nor changes once closed. */
export class SentGameClosedError extends Error {
  constructor(sentGameId: string) {
    super(`sent game ${sentGameId} is closed`);
    this.name = 'SentGameClosedError';
  }
}
