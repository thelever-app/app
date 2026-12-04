/** A device joins a league once. */
export class AlreadyInTheLeagueError extends Error {
  constructor(leagueId: string) {
    super(`this device is already a member of league ${leagueId}`);
    this.name = 'AlreadyInTheLeagueError';
  }
}
