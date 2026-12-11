import type { SignInLinkEmail, SignInLinkEmails } from '@thelever-app/identity';
import { signInLinkLanguage, type SignInLinkTexts, signInLinkTexts } from './sign-in-link-texts.ts';
import type { Email } from './smtp-mailer.ts';

/** The brand colours of the app, as its screens paint them. */
const PAPER = '#FBF6EC';
const INK = '#17140F';
const INK_MUTED = '#5E574B';
const PRIMARY = '#FFD23F';

/** The fonts of the app if the device has them; the email loads none, so no reader asks for them. */
const BODY_FONT = 'Barlow, Helvetica, Arial, sans-serif';
const DISPLAY_FONT = "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif";

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** The sentence with the address in its place, which the version in HTML puts in bold. */
function withEmail(sentence: string, email: string, html: boolean): string {
  const [before = '', after = ''] = sentence.split('{email}');
  return html
    ? `${escapeHtml(before)}<strong>${escapeHtml(email)}</strong>${escapeHtml(after)}`
    : `${before}${email}${after}`;
}

function plainText(texts: SignInLinkTexts, { to, link }: SignInLinkEmail): string {
  return [
    texts.greeting,
    withEmail(texts.introText, to, false),
    link,
    texts.expiry,
    texts.ignore,
    texts.use,
  ].join('\n\n');
}

/** A paragraph of the email, with the space under it. */
function paragraph(content: string, style = `font-size:15px;line-height:23px`): string {
  return `<tr><td style="padding:0 0 14px;${style}">${content}</td></tr>`;
}

/**
 * The version in HTML, in tables and inline styles, which every reader shows alike: the brand, the
 * button with the link, the link itself for a reader where the button does not work, and what the
 * email is used for.
 */
function html(
  texts: SignInLinkTexts,
  language: string,
  { to, link }: SignInLinkEmail,
  assetsOrigin: string,
): string {
  const href = escapeHtml(link);
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(texts.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};color:${INK};font-family:${BODY_FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAPER}">
<tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;color:${INK};font-family:${BODY_FONT}">
<tr><td style="padding:0 0 20px"><img src="${escapeHtml(assetsOrigin)}/icons/icon-192.png" width="40" height="40" alt="" style="display:inline-block;vertical-align:middle;width:40px;height:40px;border:0;border-radius:10px"><span style="display:inline-block;vertical-align:middle;padding-left:10px;font-family:${DISPLAY_FONT};font-size:27px;line-height:32px;font-weight:700">TheLever.app</span></td></tr>
${paragraph(escapeHtml(texts.greeting))}
${paragraph(withEmail(texts.intro, to, true))}
<tr><td style="padding:0 0 14px"><a href="${href}" style="display:block;padding:12px 16px;border:2px solid ${INK};border-radius:12px;background:${PRIMARY};color:${INK};font-size:16px;line-height:24px;font-weight:500;text-align:center;text-decoration:none">${escapeHtml(texts.button)}</a></td></tr>
${paragraph(escapeHtml(texts.expiry))}
${paragraph(`${escapeHtml(texts.fallback)}<br><a href="${href}" style="color:${INK_MUTED};font-size:12px;line-height:18px;word-break:break-all">${href}</a>`)}
${paragraph(escapeHtml(texts.ignore))}
${paragraph(escapeHtml(texts.use), `font-size:12px;line-height:18px;color:${INK_MUTED}`)}
</table>
</td></tr>
</table>
</body>
</html>
`;
}

/**
 * The emails with the link to sign in, in the language of the app, written from the texts of the
 * server: in plain text, and in HTML with the brand, whose icon the web serves.
 */
export class MailedSignInLinkEmails implements SignInLinkEmails {
  readonly #mailer: { send(email: Email): Promise<void> };
  readonly #assetsOrigin: string;

  constructor(mailer: { send(email: Email): Promise<void> }, assetsOrigin: string) {
    this.#mailer = mailer;
    this.#assetsOrigin = assetsOrigin;
  }

  async send(email: SignInLinkEmail): Promise<void> {
    const language = signInLinkLanguage(email.language);
    const texts = signInLinkTexts(language);
    await this.#mailer.send({
      to: email.to,
      subject: texts.subject,
      text: plainText(texts, email),
      html: html(texts, language, email, this.#assetsOrigin),
    });
  }
}
