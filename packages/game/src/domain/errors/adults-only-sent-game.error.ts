/** Nobody under 18 opens a sent game with dilemmas for adults. */
export class AdultsOnlySentGameError extends Error {
  constructor(sentGameId: string) {
    super(`sent game ${sentGameId} is only for people 18 or over`);
    this.name = 'AdultsOnlySentGameError';
  }
}
