import type { SignInLinks } from '@thelever-app/identity';
import type { ActionCodeSettings } from 'firebase-admin/auth';

/** The part of Firebase Admin's Auth the links to sign in use. */
export interface FirebaseEmailLinks {
  generateSignInWithEmailLink(email: string, settings: ActionCodeSettings): Promise<string>;
}

/**
 * The links of Firebase Auth to sign in with an email: the web opens them itself, at the address
 * it asked with, and signs in to the account of the email, which Firebase creates if it is new.
 */
export class FirebaseSignInLinks implements SignInLinks {
  readonly #auth: FirebaseEmailLinks;

  constructor(auth: FirebaseEmailLinks) {
    this.#auth = auth;
  }

  generate(email: string, continueUrl: string): Promise<string> {
    return this.#auth.generateSignInWithEmailLink(email, {
      url: continueUrl,
      handleCodeInApp: true,
    });
  }
}
