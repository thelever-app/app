import type {
  DailyNotice,
  NoticeOutcome,
  Notifier,
} from '../../application/ports/notifier.port.ts';
import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';

/** A notice as it was sent, with where it went. */
export interface SentNotice extends DailyNotice {
  readonly endpoint: string;
}

/**
 * Keeps the notices instead of sending them; the endpoints set as gone take none, nor do those
 * failing for now.
 */
export class RecordingNotifier implements Notifier {
  readonly #sent: SentNotice[] = [];
  readonly #gone = new Set<string>();
  readonly #failing = new Set<string>();
  #meanwhile: () => Promise<unknown> = async () => undefined;

  async send(subscription: PushSubscriptionSnapshot, notice: DailyNotice): Promise<NoticeOutcome> {
    await this.#meanwhile();
    if (this.#gone.has(subscription.endpoint)) return 'gone';
    if (this.#failing.has(subscription.endpoint)) return 'failed';
    this.#sent.push({ ...notice, endpoint: subscription.endpoint });
    return 'sent';
  }

  /** The browser of that endpoint no longer takes notices. */
  gone(endpoint: string): void {
    this.#gone.add(endpoint);
  }

  /** The push service of that endpoint takes no notice now, as when it is down. */
  failing(endpoint: string): void {
    this.#failing.add(endpoint);
  }

  /** Something the player does while each notice goes out. */
  whileSending(meanwhile: () => Promise<unknown>): void {
    this.#meanwhile = meanwhile;
  }

  /** Every notice sent so far, in order. */
  sent(): readonly SentNotice[] {
    return [...this.#sent];
  }
}
