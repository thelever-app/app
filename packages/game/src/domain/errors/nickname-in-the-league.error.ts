/** Two members of a league never have the same nickname. */
export class NicknameInTheLeagueError extends Error {
  constructor(nickname: string) {
    super(`nickname ${nickname} is already in the league`);
    this.name = 'NicknameInTheLeagueError';
  }
}
