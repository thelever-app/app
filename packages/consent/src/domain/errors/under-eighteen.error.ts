/** The research consent and the commercial licence consent are only for adults. */
export class UnderEighteenError extends Error {
  constructor() {
    super('the research consent is only for who is 18 or older');
    this.name = 'UnderEighteenError';
  }
}
