/** The day of a league has no reveal yet: it has not closed, or nobody answered it. */
export class LeagueDayNotRevealedError extends Error {
  constructor(day: string) {
    super(`the day ${day} of the league has not been revealed`);
    this.name = 'LeagueDayNotRevealedError';
  }
}
