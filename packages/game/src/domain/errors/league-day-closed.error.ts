export class LeagueDayClosedError extends Error {
  constructor(day: string) {
    super(`the day ${day} of the league has closed: nothing can be answered`);
    this.name = 'LeagueDayClosedError';
  }
}
