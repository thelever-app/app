import { InvalidTimeZoneError } from '../errors/invalid-time-zone.error.ts';
import { isTimeZone, localTimeOf } from '../services/local-time.ts';
import { LanguageVO } from '../vos/language.vo.ts';
import { PushSubscriptionVO, type PushSubscriptionSnapshot } from '../vos/push-subscription.vo.ts';

/** The hour of the clock of the device a notice goes out at, every day. */
export const NOTICE_HOUR = 19;

/** The notices in a row not opened after which the reminder turns off instead of notifying. */
export const NOTICES_UNOPENED_TO_TURN_OFF = 7;

export interface DailyReminderSnapshot {
  readonly identity: string;
  /** Where the notices go; null while it is off. */
  readonly subscription: PushSubscriptionSnapshot | null;
  /** That of the device, as IANA names it. */
  readonly timeZone: string;
  /** That of the device, which the notices are written in. */
  readonly language: string;
  readonly lastNotifiedOn: string | null;
  readonly unopenedInARow: number;
}

/**
 * The daily reminder of a player (glossary, «Recordatorio diario»): offered once, off until the
 * player turns it on, and then a notice (glossary, «Aviso») at 19:00 on the clock of the device,
 * once a day, which turns it off when it goes unopened too many times in a row.
 */
export class DailyReminder {
  readonly #identity: string;
  #subscription: PushSubscriptionVO | null;
  #timeZone: string;
  #language: LanguageVO;
  #lastNotifiedOn: string | null;
  #unopenedInARow: number;

  private constructor(snapshot: DailyReminderSnapshot) {
    this.#identity = snapshot.identity;
    this.#subscription = snapshot.subscription && new PushSubscriptionVO(snapshot.subscription);
    this.#timeZone = timeZoneOf(snapshot.timeZone);
    this.#language = new LanguageVO(snapshot.language);
    this.#lastNotifiedOn = snapshot.lastNotifiedOn;
    this.#unopenedInARow = snapshot.unopenedInARow;
  }

  /** It is offered the first time the player votes a daily dilemma: off, with the device. */
  static offer({
    identity,
    timeZone,
    language,
  }: {
    readonly identity: string;
    readonly timeZone: string;
    readonly language: string;
  }): DailyReminder {
    return new DailyReminder({
      identity,
      subscription: null,
      timeZone,
      language,
      lastNotifiedOn: null,
      unopenedInARow: 0,
    });
  }

  static fromSnapshot(snapshot: DailyReminderSnapshot): DailyReminder {
    return new DailyReminder(snapshot);
  }

  get identity(): string {
    return this.#identity;
  }

  get isOn(): boolean {
    return this.#subscription !== null;
  }

  get language(): string {
    return this.#language.value;
  }

  /** On, with the browser of the device and its clock and language, counting from nothing. */
  turnOn({
    subscription,
    timeZone,
    language,
  }: {
    readonly subscription: PushSubscriptionSnapshot;
    readonly timeZone: string;
    readonly language: string;
  }): void {
    this.#subscription = new PushSubscriptionVO(subscription);
    this.votedFrom({ timeZone, language });
    this.#unopenedInARow = 0;
  }

  /** Off, forgetting where the notices went. */
  turnOff(): void {
    this.#subscription = null;
  }

  /** The player votes a daily dilemma from a device: the notices follow its clock and language. */
  votedFrom({
    timeZone,
    language,
  }: {
    readonly timeZone: string;
    readonly language: string;
  }): void {
    this.#timeZone = timeZoneOf(timeZone);
    this.#language = new LanguageVO(language);
  }

  /**
   * The day a notice is due at that instant, on the clock of the device: while on, within the hour
   * of the notices, once a day; where the clock is half an hour off the hour, at 19:30.
   */
  dayDueAt(at: Date): string | undefined {
    if (!this.isOn) return undefined;
    const { day, hour } = localTimeOf(at, this.#timeZone);
    return hour === NOTICE_HOUR && day !== this.#lastNotifiedOn ? day : undefined;
  }

  /**
   * The notice of that day goes out, unless too many in a row went unopened: then it turns off
   * instead. Whether it goes out.
   */
  notify(day: string): boolean {
    if (this.#unopenedInARow >= NOTICES_UNOPENED_TO_TURN_OFF) {
      this.turnOff();
      return false;
    }
    this.#lastNotifiedOn = day;
    this.#unopenedInARow += 1;
    return true;
  }

  /** The player opened a notice: those not opened count again from nothing. */
  opened(): void {
    this.#unopenedInARow = 0;
  }

  /** The same reminder, of another identity, as when a device signs in to an account. */
  of(identity: string): DailyReminder {
    return new DailyReminder({ ...this.toSnapshot(), identity });
  }

  /** Where the notices go, while it is on. */
  get subscription(): PushSubscriptionSnapshot | null {
    return this.#subscription?.toSnapshot() ?? null;
  }

  toSnapshot(): DailyReminderSnapshot {
    return {
      identity: this.#identity,
      subscription: this.subscription,
      timeZone: this.#timeZone,
      language: this.#language.value,
      lastNotifiedOn: this.#lastNotifiedOn,
      unopenedInARow: this.#unopenedInARow,
    };
  }
}

function timeZoneOf(timeZone: string): string {
  if (!isTimeZone(timeZone)) throw new InvalidTimeZoneError(timeZone);
  return timeZone;
}
