export class NoDailyVoteError extends Error {
  constructor(day: string, ambience: string) {
    super(`this identity has not answered the ${ambience} daily dilemma of ${day}`);
    this.name = 'NoDailyVoteError';
  }
}
