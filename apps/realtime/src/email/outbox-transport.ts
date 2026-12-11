import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTransport, type Transporter } from 'nodemailer';

/**
 * Sends the emails to a folder instead of a mailbox, each in a JSON file of its own, as nodemailer
 * writes it: locally and in the e2e, where there is no SMTP, the emails are read there. The names
 * of the files sort in the order the emails were sent.
 */
export function outboxTransport(folder: string): Pick<Transporter, 'sendMail'> {
  const json = createTransport({ jsonTransport: true });
  let sent = 0;
  return {
    sendMail: async (mail) => {
      const info = await json.sendMail(mail);
      sent += 1;
      const name = `${Date.now()}-${String(sent).padStart(9, '0')}-${randomUUID()}.json`;
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, name), String(info.message));
      return info;
    },
  };
}
