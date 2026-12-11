/** What a valid token tells: the identity behind it (the uid of Firebase Auth) and whether it is an account's. */
export interface VerifiedToken {
  readonly identity: string;
  /** The identity signed in with an email, not anonymously. */
  readonly hasAccount: boolean;
}

/** Turns the token a client sends into the identity behind it. */
export interface TokenVerifier {
  /** Throws InvalidTokenError if the token is not valid. */
  verify(token: string): Promise<VerifiedToken>;
}

export class InvalidTokenError extends Error {
  constructor() {
    super('the token is not valid');
    this.name = 'InvalidTokenError';
  }
}
