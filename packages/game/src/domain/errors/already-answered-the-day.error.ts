/** The answer of the day of a league is final: the vote is the one that counts for the world. */
export class AlreadyAnsweredTheDayError extends Error {
  constructor(memberId: string, day: string) {
    super(`member ${memberId} already answered the day ${day}: it cannot be changed`);
    this.name = 'AlreadyAnsweredTheDayError';
  }
}
