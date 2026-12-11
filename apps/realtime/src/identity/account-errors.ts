/** The token is of an identity signed in anonymously, where only an account's is accepted. */
export class AccountRequiredError extends Error {
  constructor() {
    super('the token is not of an account');
    this.name = 'AccountRequiredError';
  }
}

/** The token is of an account, where only one of an identity signed in anonymously is accepted. */
export class AnonymousRequiredError extends Error {
  constructor() {
    super('the token is of an account');
    this.name = 'AnonymousRequiredError';
  }
}
