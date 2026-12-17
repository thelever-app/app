import { describe, expect, it } from 'vitest';
import { FirebaseAccountEmails } from '../../identity/firebase-account-emails.ts';

describe('FirebaseAccountEmails', () => {
  it('should give the email of the account of the identity', async () => {
    // Arrange
    const emails = new FirebaseAccountEmails({
      getUser: async (uid) => ({ email: `${uid}@example.com` }),
    });

    // Act
    const email = await emails.emailOf('uid-ana');

    // Assert
    expect(email).toBe('uid-ana@example.com');
  });

  it('should give none for an identity without an email', async () => {
    // Arrange
    const emails = new FirebaseAccountEmails({ getUser: async () => ({}) });

    // Act
    const email = await emails.emailOf('uid-ana');

    // Assert
    expect(email).toBeNull();
  });

  it('should give none for a user Firebase no longer has', async () => {
    // Arrange
    const emails = new FirebaseAccountEmails({
      getUser: async () =>
        Promise.reject(Object.assign(new Error('gone'), { code: 'auth/user-not-found' })),
    });

    // Act
    const email = await emails.emailOf('uid-ana');

    // Assert
    expect(email).toBeNull();
  });

  it('should fail when Firebase fails, so the email is sent again', async () => {
    // Arrange
    const emails = new FirebaseAccountEmails({
      getUser: async () =>
        Promise.reject(Object.assign(new Error('down'), { code: 'auth/internal-error' })),
    });

    // Act & Assert
    await expect(emails.emailOf('uid-ana')).rejects.toThrow('down');
  });
});
