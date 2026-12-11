import { LanguageDto } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';
import { MailedSignInLinkEmails } from '../../email/mailed-sign-in-link-emails.ts';
import type { Email } from '../../email/smtp-mailer.ts';

const LINK = 'https://auth.test/link?mode=signIn&oobCode=code&lang=ca';

function setUp() {
  const sent: Email[] = [];
  const emails = new MailedSignInLinkEmails(
    { send: async (email) => void sent.push(email) },
    'https://app.test',
  );
  return { sent, emails };
}

describe('MailedSignInLinkEmails', () => {
  it('should send the link in the language of the app, with its button and in plain text', async () => {
    // Arrange
    const { sent, emails } = setUp();

    // Act
    await emails.send({ to: 'test@example.com', link: LINK, language: 'ca' });

    // Assert
    const [email] = sent;
    expect(email).toMatchObject({
      to: 'test@example.com',
      subject: 'El teu enllaç per entrar a TheLever',
    });
    expect(email?.text).toContain(`entrar a TheLever amb test@example.com.`);
    expect(email?.text).toContain(`\n\n${LINK}\n\n`);
    expect(email?.html).toContain('<html lang="ca">');
    expect(email?.html).toContain(
      'href="https://auth.test/link?mode=signIn&amp;oobCode=code&amp;lang=ca"',
    );
    expect(email?.html).toContain('>Entrar a TheLever</a>');
    expect(email?.html).toContain('<strong>test@example.com</strong>');
    expect(email?.html).toContain('src="https://app.test/icons/icon-192.png"');
  });

  it('should write it in the language of the app by default when the app asked in another', async () => {
    // Arrange
    const { sent, emails } = setUp();

    // Act
    await emails.send({ to: 'test@example.com', link: LINK, language: 'xx' });

    // Assert
    expect(sent[0]?.subject).toBe('Tu enlace para entrar en TheLever');
    expect(sent[0]?.html).toContain('<html lang="es">');
  });

  it('should keep the markup of an address out of the HTML', async () => {
    // Arrange
    const { sent, emails } = setUp();

    // Act
    await emails.send({ to: '"<b>"@example.com', link: LINK, language: 'en' });

    // Assert
    expect(sent[0]?.html).toContain('<strong>&quot;&lt;b&gt;&quot;@example.com</strong>');
    expect(sent[0]?.html).not.toContain('<b>');
  });

  it.each(LanguageDto.options)('should have every text of the email in %s', async (language) => {
    // Arrange
    const { sent, emails } = setUp();

    // Act
    await emails.send({ to: 'test@example.com', link: LINK, language });

    // Assert
    expect(sent[0]?.html).toContain(`<html lang="${language}">`);
    expect(sent[0]?.html).not.toMatch(/\{email\}|undefined/);
    expect(sent[0]?.text).not.toMatch(/\{email\}|undefined/);
  });
});
