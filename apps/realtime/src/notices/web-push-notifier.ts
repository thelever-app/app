import type {
  DailyNotice,
  NoticeOutcome,
  Notifier,
  PushSubscriptionSnapshot,
} from '@thelever-app/dilemmas';
import { sendNotification, WebPushError, type RequestOptions } from 'web-push';
import { noticeTextsIn } from './notice-texts.ts';

/** Where a notice opens the app: its home, with the mark that says a notice opened it. */
export const OPENED_FROM_A_NOTICE_PATH = '/app?from=daily-reminder';

/** The keys of the server that sends the notices (VAPID), and who to tell if they go wrong. */
export interface NoticeKeys {
  readonly publicKey: string;
  readonly privateKey: string;
  /** A mailto: or https: address of whoever sends them, which the push services may write to. */
  readonly subject: string;
}

/** What the service worker of the web shows: the words of the notice and where it opens. */
export interface NoticePayload {
  readonly title: string;
  readonly body: string;
  readonly url: string;
}

/**
 * Statuses with which the push service says it no longer takes that subscription: gone, or made
 * for other keys, or not one of its own.
 */
const GONE = new Set([400, 403, 404, 410]);

/** How long a notice may take to go out before the next one: the job sends them one by one. */
const DEADLINE_MS = 15_000;

/**
 * Sends the notices with the Web Push protocol to the push service of each browser. A notice not
 * delivered within the evening is no longer worth it, and a new one replaces it while it waits.
 */
export class WebPushNotifier implements Notifier {
  readonly #options: RequestOptions;
  readonly #send: typeof sendNotification;
  readonly #deadlineMs: number;

  constructor(
    keys: NoticeKeys,
    send: typeof sendNotification = sendNotification,
    deadlineMs = DEADLINE_MS,
  ) {
    this.#options = {
      vapidDetails: keys,
      TTL: 4 * 60 * 60,
      urgency: 'normal',
      topic: 'daily-dilemma',
      timeout: 10_000,
    };
    this.#send = send;
    this.#deadlineMs = deadlineMs;
  }

  async send(subscription: PushSubscriptionSnapshot, notice: DailyNotice): Promise<NoticeOutcome> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<'failed'>((resolve) => {
      timer = setTimeout(() => resolve('failed'), this.#deadlineMs);
    });
    const sending = this.#send(subscription, JSON.stringify(payloadOf(notice)), this.#options).then(
      () => 'sent' as const,
      (error: unknown) =>
        error instanceof WebPushError && GONE.has(error.statusCode) ? 'gone' : 'failed',
    );
    try {
      return await Promise.race([sending, late]);
    } finally {
      clearTimeout(timer);
    }
  }
}

/** The words of the notice in its language: the league waiting in the title, if one is. */
export function payloadOf({ language, question, league }: DailyNotice): NoticePayload {
  const texts = noticeTextsIn(language);
  return {
    title: league === null ? texts.title : texts.leagueWaiting.replace('{league}', () => league),
    body: question,
    url: OPENED_FROM_A_NOTICE_PATH,
  };
}
