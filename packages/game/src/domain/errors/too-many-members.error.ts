export class TooManyMembersError extends Error {
  constructor(maximum: number) {
    super(`a sent game has at most ${maximum} members`);
    this.name = 'TooManyMembersError';
  }
}
