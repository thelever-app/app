/** Only the founder takes members out of a league and brings them back. */
export class NotTheFounderError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} is not the founder: only the founder manages the league`);
    this.name = 'NotTheFounderError';
  }
}
