export class LeagueNotFoundError extends Error {
  constructor(leagueId: string) {
    super(`league ${leagueId} does not exist`);
    this.name = 'LeagueNotFoundError';
  }
}
