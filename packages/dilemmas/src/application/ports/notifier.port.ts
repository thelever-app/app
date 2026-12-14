import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';

/** A notice of the daily reminder (glossary, «Aviso»), in the language of the device. */
export interface DailyNotice {
  readonly language: string;
  /** The question of the classic dilemma of the day, in that language. */
  readonly question: string;
  /** The league that is waiting for the player, if one is. */
  readonly league: string | null;
}

/** Sends the notices to the browser of a device. */
export interface Notifier {
  /** Whether it went out, or the browser no longer takes notices there and never will. */
  send(subscription: PushSubscriptionSnapshot, notice: DailyNotice): Promise<'sent' | 'gone'>;
}
