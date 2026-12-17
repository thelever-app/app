import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type Database,
  databaseConfigFrom,
  openDatabase,
  openListenClient,
} from '@thelever-app/db';
import { initializeApp } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { LanguageTagTranslator } from '@thelever-app/dilemmas/in-memory';
import { CONTACT_EMAIL } from '@thelever-app/moderation';
import { createTransport } from 'nodemailer';
import { composeRealtimeServer } from './composition/index.ts';
import { MailedSignInLinkEmails } from './email/mailed-sign-in-link-emails.ts';
import { outboxTransport } from './email/outbox-transport.ts';
import { SmtpMailer } from './email/smtp-mailer.ts';
import { DbIpCountryLookup, NoCountryLookup } from './first-access/country-lookup.ts';
import { AnthropicDilemmaFilter } from './moderation/anthropic-dilemma-filter.ts';
import { MeteredMessages } from './telemetry/metered-messages.ts';
import { FileScriptedDilemmaFilter } from './moderation/file-scripted-dilemma-filter.ts';
import { AnthropicTranslator } from './translation/anthropic-translator.ts';
import { PING_INTERVAL_MS } from './rooms/sockets/heartbeat.ts';
import { BEAT_EVERY_MS, SILENT_AFTER_MS } from './rooms/silent-instances.ts';
import { OpenAccess } from './identity/access-gate.ts';
import { UncheckedAppCheck } from './identity/app-check-verifier.ts';
import { FirebaseAppCheckVerifier } from './identity/firebase-app-check-verifier.ts';
import { FirebaseAuthUsers } from './identity/firebase-auth-users.ts';
import { FirebaseSignInLinks } from './identity/firebase-sign-in-links.ts';
import { FirebaseTokenVerifier } from './identity/firebase-token-verifier.ts';
import { SecretFileAccessGate } from './identity/secret-file-access-gate.ts';
import { CloudLoggingLogger } from './telemetry/cloud-logging-logger.ts';
import { shutdownTelemetry } from './telemetry/register.ts';

const port = Number(process.env.PORT ?? 3000);
const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set');
const poolSize = Number(process.env.DB_POOL_SIZE ?? 5);
// The Firebase project of each environment is its Google Cloud project, where its traces live.
const logger = new CloudLoggingLogger({ projectId });

// With FIREBASE_AUTH_EMULATOR_HOST set, Firebase Admin trusts the tokens of the local emulator instead.
const firebase = initializeApp({ projectId });
const tokenVerifier = new FirebaseTokenVerifier(getAuth(firebase));
// The deployment of dev and prod asks for App Check; locally and in the e2e there is none.
const appCheckVerifier =
  process.env.APP_CHECK === 'required'
    ? new FirebaseAppCheckVerifier(getAppCheck(firebase))
    : new UncheckedAppCheck();
// Dev and prod, while closed, mount their access code from Secret Manager at ACCESS_CODE_FILE;
// without it the gate is open. A file it cannot read stops the server before it serves anyone.
const accessCodeFile = process.env.ACCESS_CODE_FILE;
const accessGate = accessCodeFile
  ? await SecretFileAccessGate.open(accessCodeFile)
  : new OpenAccess();

// The image of dev and prod carries the countries of DB-IP Lite at DBIP_COUNTRY_FILE; locally
// there is none, and every address counts as the rest of the world.
const countryFile = process.env.DBIP_COUNTRY_FILE;
const countryLookup = countryFile
  ? await DbIpCountryLookup.open(countryFile)
  : new NoCountryLookup();

// DATABASE_URL locally and in CI; CLOUD_SQL_INSTANCE and DB_USER in Cloud Run.
const databaseConfig = databaseConfigFrom(process.env);
const database = await openDatabase<Database>(databaseConfig, {
  maxConnections: poolSize,
  logger,
});

// The origins the web is served from, separated by spaces; locally, those of Vite.
const webOrigins = (process.env.WEB_ORIGINS ?? 'http://localhost:5173 http://localhost:4173')
  .split(' ')
  .filter((origin) => origin.length > 0);

// Dev and prod send the links to sign in from the mailbox of SMTP_USER at SMTP_HOST, with its
// password from Secret Manager; locally and in the e2e, to the JSON files of MAIL_OUTBOX_DIR.
const smtpHost = process.env.SMTP_HOST;
const mailSender = process.env.SMTP_USER ?? 'noreply@thelever.app';
const outbox = process.env.MAIL_OUTBOX_DIR ?? join(tmpdir(), 'thelever-outbox');
const smtpPassword = process.env.SMTP_PASSWORD;
if (smtpHost && !smtpPassword) throw new Error('SMTP_PASSWORD is not set');
const mailTransport = smtpHost
  ? createTransport({
      host: smtpHost,
      port: 465,
      secure: true,
      auth: { user: mailSender, pass: smtpPassword },
      // A device waits for the answer: a mailbox that does not answer fails within seconds.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    })
  : outboxTransport(outbox);
if (!smtpHost) logger.info('the emails go to the outbox', { outbox });

// The public key of the notices of the daily reminder, which the jobs send with its private key;
// none locally, where the app does not offer the reminder.
const noticesPublicKey = process.env.VAPID_PUBLIC_KEY;

// Dev and prod review, classify and translate the dilemmas the players write with Claude, with the
// key Secret Manager keeps as anthropic-api-key. Locally and in the e2e, without the key, the
// filter says what the JSON file of DILEMMA_FILTER_SCRIPT says of each word, and approves every
// other dilemma for everyone; the translator writes the language in front. The tokens of each
// request go to a metric, by what it was for.
const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
const anthropic = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : null;
const filterScript =
  process.env.DILEMMA_FILTER_SCRIPT ?? join(tmpdir(), 'thelever-dilemma-filter.json');
if (!anthropic) logger.info('the dilemmas of the players follow a script', { filterScript });

const server = await composeRealtimeServer({
  dilemmaFilter: anthropic
    ? new AnthropicDilemmaFilter(new MeteredMessages(anthropic.messages, 'filter'))
    : new FileScriptedDilemmaFilter(filterScript),
  translator: anthropic
    ? new AnthropicTranslator(new MeteredMessages(anthropic.messages, 'translation'))
    : new LanguageTagTranslator(),
  ...(noticesPublicKey && { noticesPublicKey }),
  tokenVerifier,
  identityProvider: new FirebaseAuthUsers(getAuth(firebase)),
  signInLinks: new FirebaseSignInLinks(getAuth(firebase)),
  // The icon of the brand in the email is the one the first origin of the web serves.
  signInLinkEmails: new MailedSignInLinkEmails(
    new SmtpMailer(mailTransport, { from: `TheLever <${mailSender}>`, replyTo: CONTACT_EMAIL }),
    webOrigins[0] ?? '',
  ),
  appCheckVerifier,
  accessGate,
  pingIntervalMs: PING_INTERVAL_MS,
  logger,
  webOrigins,
  countryLookup,
  storage: {
    kind: 'postgres',
    db: database.db,
    openListenClient: () => openListenClient(databaseConfig),
    instanceId: randomUUID(),
    beatEveryMs: BEAT_EVERY_MS,
    silentAfterMs: SILENT_AFTER_MS,
  },
});

server.http.listen(port, () => {
  logger.info('listening', { port });
});

// Cloud Run sends SIGTERM and waits 10 s before it kills the instance; locally, Ctrl+C sends SIGINT.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server
      .shutdown()
      .catch((error: unknown) => logger.error('leaving cleanly failed', error))
      .finally(() => {
        // Last, so the spans of leaving are sent too, even when closing the database failed.
        database
          .close()
          .catch((error: unknown) => logger.error('closing the database failed', error))
          .then(shutdownTelemetry)
          .finally(() => process.exit(0));
      });
  });
}
