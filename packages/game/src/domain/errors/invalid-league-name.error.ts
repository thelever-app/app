export class InvalidLeagueNameError extends Error {
  constructor(name: string) {
    super(`a league is named with 1 to 40 characters, not "${name}"`);
    this.name = 'InvalidLeagueNameError';
  }
}
