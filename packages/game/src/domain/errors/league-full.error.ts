export class LeagueFullError extends Error {
  constructor(maximum: number) {
    super(`a league has at most ${maximum} members`);
    this.name = 'LeagueFullError';
  }
}
