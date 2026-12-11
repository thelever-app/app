import type { SignInLinkEmail, SignInLinkEmails, SignInLinks } from '@thelever-app/identity';

/** The links of the authentication provider, as the tests see them: the email and the address in it. */
export class FakeSignInLinks implements SignInLinks {
  async generate(email: string, continueUrl: string): Promise<string> {
    return `${continueUrl}?for=${encodeURIComponent(email)}`;
  }
}

/** The emails with the link to sign in, as the tests see them: those sent. */
export class SentSignInLinkEmails implements SignInLinkEmails {
  readonly sent: SignInLinkEmail[] = [];

  async send(email: SignInLinkEmail): Promise<void> {
    this.sent.push(email);
  }
}
