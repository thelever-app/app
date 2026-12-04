/** Whoever the founder took out comes back only if the founder brings them back. */
export class TakenOutOfTheLeagueError extends Error {
  constructor(leagueId: string) {
    super(`this device was taken out of league ${leagueId}: only the founder can bring it back`);
    this.name = 'TakenOutOfTheLeagueError';
  }
}
