import type { AccountEmails } from '@thelever-app/moderation';

/** The part of Firebase Admin's Auth the emails of the accounts read. */
export interface FirebaseUserReader {
  getUser(uid: string): Promise<{ readonly email?: string | undefined }>;
}

/**
 * The email an account signed in with, as Firebase Auth keeps it: none for an identity without an
 * account or one already deleted.
 */
export class FirebaseAccountEmails implements AccountEmails {
  readonly #users: FirebaseUserReader;

  constructor(users: FirebaseUserReader) {
    this.#users = users;
  }

  async emailOf(identity: string): Promise<string | null> {
    try {
      const { email } = await this.#users.getUser(identity);
      return email ?? null;
    } catch (error) {
      if ((error as { code?: unknown }).code === 'auth/user-not-found') return null;
      throw error;
    }
  }
}
