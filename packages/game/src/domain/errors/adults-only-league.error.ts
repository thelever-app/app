/** Nobody under 18 founds or joins a Spicy league. */
export class AdultsOnlyLeagueError extends Error {
  constructor(leagueId: string) {
    super(`league ${leagueId} is only for people 18 or over`);
    this.name = 'AdultsOnlyLeagueError';
  }
}
