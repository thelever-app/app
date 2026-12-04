/** A day that is not today anywhere on the planet: a device asked for a day before or after. */
export class NotTodayError extends Error {
  constructor(day: string) {
    super(`${day} is not today anywhere`);
    this.name = 'NotTodayError';
  }
}
