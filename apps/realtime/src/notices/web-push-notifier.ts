import type { DailyNotice, Notifier, PushSubscriptionSnapshot } from '@thelever-app/dilemmas';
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

/** Statuses with which the push service says the subscription is no more. */
const GONE = new Set([404, 410]);

/**
 * Sends the notices with the Web Push protocol to the push service of each browser. A notice not
 * delivered within the evening is no longer worth it, and a new one replaces it while it waits.
 */
export class WebPushNotifier implements Notifier {
  readonly #options: RequestOptions;
  readonly #send: typeof sendNotification;

  constructor(keys: NoticeKeys, send: typeof sendNotification = sendNotification) {
    this.#options = {
      vapidDetails: keys,
      TTL: 4 * 60 * 60,
      urgency: 'normal',
      topic: 'daily-dilemma',
      timeout: 10_000,
    };
    this.#send = send;
  }

  async send(
    subscription: PushSubscriptionSnapshot,
    notice: DailyNotice,
  ): Promise<'sent' | 'gone'> {
    try {
      await this.#send(subscription, JSON.stringify(payloadOf(notice)), this.#options);
      return 'sent';
    } catch (error) {
      if (error instanceof WebPushError && GONE.has(error.statusCode)) return 'gone';
      throw error;
    }
  }
}

/** The words of the notice in its language: the league waiting in the title, if one is. */
export function payloadOf({ language, question, league }: DailyNotice): NoticePayload {
  const texts = noticeTextsIn(language);
  return {
    title: league === null ? texts.title : texts.leagueWaiting.replace('{league}', league),
    body: question,
    url: OPENED_FROM_A_NOTICE_PATH,
  };
}
