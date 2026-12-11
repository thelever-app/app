import type { SignInLinkEmails } from '../ports/sign-in-link-emails.port.ts';
import type { SignInLinks } from '../ports/sign-in-links.port.ts';

export interface SendSignInLinkInput {
  /** The email of the account to sign in to, new or not. */
  readonly email: string;
  /** The language of the app, which the email is written in. */
  readonly language: string;
  /** The address of the app that opens the link. */
  readonly continueUrl: string;
}

export interface SendSignInLinkDependencies {
  readonly links: SignInLinks;
  readonly emails: SignInLinkEmails;
}

/** A device asks for the link to sign in to the account of an email, which gets it by email. */
export class SendSignInLinkUseCase {
  readonly #links: SignInLinks;
  readonly #emails: SignInLinkEmails;

  constructor({ links, emails }: SendSignInLinkDependencies) {
    this.#links = links;
    this.#emails = emails;
  }

  async execute({ email, language, continueUrl }: SendSignInLinkInput): Promise<void> {
    const link = await this.#links.generate(email, continueUrl);
    await this.#emails.send({ to: email, link, language });
  }
}
