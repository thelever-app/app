import type { DailyNotice, Notifier } from '../../application/ports/notifier.port.ts';
import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';

/** A notice as it was sent, with where it went. */
export interface SentNotice extends DailyNotice {
  readonly endpoint: string;
}

/** Keeps the notices instead of sending them; the endpoints set as gone take none. */
export class RecordingNotifier implements Notifier {
  readonly #sent: SentNotice[] = [];
  readonly #gone = new Set<string>();

  async send(
    subscription: PushSubscriptionSnapshot,
    notice: DailyNotice,
  ): Promise<'sent' | 'gone'> {
    if (this.#gone.has(subscription.endpoint)) return 'gone';
    this.#sent.push({ ...notice, endpoint: subscription.endpoint });
    return 'sent';
  }

  /** The browser of that endpoint no longer takes notices. */
  gone(endpoint: string): void {
    this.#gone.add(endpoint);
  }

  /** Every notice sent so far, in order. */
  sent(): readonly SentNotice[] {
    return [...this.#sent];
  }
}
