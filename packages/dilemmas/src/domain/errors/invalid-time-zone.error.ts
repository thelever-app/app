export class InvalidTimeZoneError extends Error {
  constructor(timeZone: string) {
    super(`${timeZone} is not a time zone IANA knows`);
    this.name = 'InvalidTimeZoneError';
  }
}
