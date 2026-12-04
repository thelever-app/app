/** The founder leaves the league, but never takes themselves out. */
export class CannotTakeOutTheFounderError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} is the founder: the founder leaves the league instead`);
    this.name = 'CannotTakeOutTheFounderError';
  }
}
