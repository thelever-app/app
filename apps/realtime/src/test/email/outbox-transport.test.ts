import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { outboxTransport } from '../../email/outbox-transport.ts';
import { SmtpMailer } from '../../email/smtp-mailer.ts';

const folders: string[] = [];

afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true, force: true });
});

describe('outboxTransport', () => {
  it('should write each email in a file of its own in the outbox, in the order sent', async () => {
    // Arrange
    const outbox = join(await mkdtemp(join(tmpdir(), 'thelever-outbox-test-')), 'outbox');
    folders.push(outbox);
    const mailer = new SmtpMailer(outboxTransport(outbox), {
      from: 'TheLever <no-reply@thelever.test>',
      replyTo: 'contact@thelever.test',
    });

    // Act
    await mailer.send({ to: 'a@example.com', subject: 'First', text: 'TestText', html: '<p/>' });
    await mailer.send({ to: 'b@example.com', subject: 'Second', text: 'TestText' });

    // Assert
    const files = (await readdir(outbox)).sort();
    const emails = await Promise.all(
      files.map(async (file) => JSON.parse(await readFile(join(outbox, file), 'utf8')) as object),
    );
    expect(emails).toEqual([
      expect.objectContaining({ to: [{ address: 'a@example.com', name: '' }], html: '<p/>' }),
      expect.objectContaining({ to: [{ address: 'b@example.com', name: '' }], subject: 'Second' }),
    ]);
  });
});
