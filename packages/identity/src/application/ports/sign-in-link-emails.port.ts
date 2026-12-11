/** The email with the link to sign in, in the language of the app that asked for it. */
export interface SignInLinkEmail {
  readonly to: string;
  readonly link: string;
  readonly language: string;
}

/** Sends the emails with the link to sign in. */
export interface SignInLinkEmails {
  send(email: SignInLinkEmail): Promise<void>;
}
