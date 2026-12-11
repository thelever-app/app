import { describe, expect, it } from 'vitest';
import type { SignInLinkEmail, SignInLinkEmails } from '../../ports/sign-in-link-emails.port.ts';
import type { SignInLinks } from '../../ports/sign-in-links.port.ts';
import { SendSignInLinkUseCase } from '../../use-cases/send-sign-in-link.use-case.ts';

/** A link of its own for each email and address of the app, as the authentication provider gives it. */
class FakeSignInLinks implements SignInLinks {
  async generate(email: string, continueUrl: string): Promise<string> {
    return `${continueUrl}?for=${email}`;
  }
}

/** The emails sent, in the order they were. */
class SentEmails implements SignInLinkEmails {
  readonly sent: SignInLinkEmail[] = [];

  async send(email: SignInLinkEmail): Promise<void> {
    this.sent.push(email);
  }
}

describe('SendSignInLinkUseCase', () => {
  it('should send the email the link of its account, in the language of the app', async () => {
    // Arrange
    const emails = new SentEmails();
    const useCase = new SendSignInLinkUseCase({ links: new FakeSignInLinks(), emails });

    // Act
    await useCase.execute({
      email: 'test@example.com',
      language: 'ca',
      continueUrl: 'https://app.test/sign-in/link',
    });

    // Assert
    expect(emails.sent).toEqual([
      {
        to: 'test@example.com',
        link: 'https://app.test/sign-in/link?for=test@example.com',
        language: 'ca',
      },
    ]);
  });

  it('should send nothing when the link could not be generated', async () => {
    // Arrange
    const emails = new SentEmails();
    const useCase = new SendSignInLinkUseCase({
      links: { generate: () => Promise.reject(new Error('quota exceeded')) },
      emails,
    });

    // Act
    const sending = useCase.execute({
      email: 'test@example.com',
      language: 'es',
      continueUrl: 'https://app.test/sign-in/link',
    });

    // Assert
    await expect(sending).rejects.toThrow('quota exceeded');
    expect(emails.sent).toEqual([]);
  });
});
