import { describe, expect, it } from 'vitest';
import { FirebaseSignInLinks } from '../../identity/firebase-sign-in-links.ts';

describe('FirebaseSignInLinks', () => {
  it('should generate the link of the email, which the app opens at the address given', async () => {
    // Arrange
    const asked: unknown[] = [];
    const links = new FirebaseSignInLinks({
      generateSignInWithEmailLink: async (email, settings) => {
        asked.push({ email, settings });
        return 'https://auth.test/link?oobCode=code';
      },
    });

    // Act
    const link = await links.generate('test@example.com', 'https://app.test/sign-in/link');

    // Assert
    expect(link).toBe('https://auth.test/link?oobCode=code');
    expect(asked).toEqual([
      {
        email: 'test@example.com',
        settings: { url: 'https://app.test/sign-in/link', handleCodeInApp: true },
      },
    ]);
  });
});
