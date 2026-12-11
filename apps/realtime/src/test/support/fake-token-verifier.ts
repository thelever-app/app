import {
  InvalidTokenError,
  type TokenVerifier,
  type VerifiedToken,
} from '../../identity/token-verifier.ts';

/** Test data: the token of an anonymous identity, as the fake verifier understands it. */
export function tokenOf(identity: string): string {
  return `token-of-${identity}`;
}

/** Test data: the token of an identity with an account, as the fake verifier understands it. */
export function accountTokenOf(identity: string): string {
  return `account-token-of-${identity}`;
}

/** Accepts the tokens made with tokenOf and accountTokenOf and rejects anything else, as Firebase would. */
export class FakeTokenVerifier implements TokenVerifier {
  async verify(token: string): Promise<VerifiedToken> {
    if (token.startsWith('token-of-')) {
      return { identity: token.slice('token-of-'.length), hasAccount: false };
    }
    if (token.startsWith('account-token-of-')) {
      return { identity: token.slice('account-token-of-'.length), hasAccount: true };
    }
    throw new InvalidTokenError();
  }
}
