import type { AccountEmails } from '../../application/ports/account-emails.port.ts';

/** The emails of the accounts, as a test sets them. */
export class InMemoryAccountEmails implements AccountEmails {
  readonly #emails = new Map<string, string>();

  set(identity: string, email: string): void {
    this.#emails.set(identity, email);
  }

  async emailOf(identity: string): Promise<string | null> {
    return this.#emails.get(identity) ?? null;
  }
}
