export class NotInTheLeagueError extends Error {
  constructor(who: string) {
    super(`${who} is not a member of the league`);
    this.name = 'NotInTheLeagueError';
  }
}
