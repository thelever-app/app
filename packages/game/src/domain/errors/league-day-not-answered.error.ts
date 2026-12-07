/** Only a member who answered the day of a league predicts who joined after. */
export class LeagueDayNotAnsweredError extends Error {
  constructor(memberId: string, day: string) {
    super(`member ${memberId} has not answered the day ${day} of the league`);
    this.name = 'LeagueDayNotAnsweredError';
  }
}
