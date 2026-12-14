import { DailyReminder } from '../../domain/entities/daily-reminder.ts';
import { InvalidTimeZoneError } from '../../domain/errors/invalid-time-zone.error.ts';
import { isTimeZone } from '../../domain/services/local-time.ts';
import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';
import type { DailyReminderRepository } from '../ports/daily-reminder-repository.port.ts';

export interface TurnOnDailyReminderInput {
  readonly identity: string;
  /** The one the browser of the device gave on allowing the notices. */
  readonly subscription: PushSubscriptionSnapshot;
  /** That of the device, as IANA names it. */
  readonly timeZone: string;
  readonly language: string;
}

/**
 * The player turns on the daily reminder, when it is offered or from the settings: the notices go
 * to the browser of that device, on its clock and in its language, and no longer to another
 * identity that turned it on in that browser before.
 */
export class TurnOnDailyReminderUseCase {
  readonly #reminders: DailyReminderRepository;

  constructor(reminders: DailyReminderRepository) {
    this.#reminders = reminders;
  }

  async execute({
    identity,
    subscription,
    timeZone,
    language,
  }: TurnOnDailyReminderInput): Promise<void> {
    const reminder =
      (await this.#reminders.find(identity)) ??
      DailyReminder.offer({ identity, timeZone, language });
    reminder.turnOn({ subscription, timeZone, language });
    // A browser takes the notices of one identity: the last one to turn them on in it.
    for (const other of await this.#reminders.findOnWith(subscription.endpoint)) {
      if (other.identity === identity) continue;
      other.turnOff();
      await this.#reminders.save(other);
    }
    await this.#reminders.save(reminder);
  }
}

export interface OfferDailyReminderInput {
  readonly identity: string;
  /** That of the device the player gave the vote of the day from, as IANA names it. */
  readonly timeZone: string;
  readonly language: string;
}

/**
 * The player gave the vote of the day from a device, alone or in a league: the daily reminder is
 * offered the first time, once for the player wherever they vote, and follows the clock and the
 * language of the device of each vote.
 */
export class OfferDailyReminderUseCase {
  readonly #reminders: DailyReminderRepository;

  constructor(reminders: DailyReminderRepository) {
    this.#reminders = reminders;
  }

  async execute({
    identity,
    timeZone,
    language,
  }: OfferDailyReminderInput): Promise<{ readonly offerReminder: boolean }> {
    if (!isTimeZone(timeZone)) throw new InvalidTimeZoneError(timeZone);
    const reminder = await this.#reminders.find(identity);
    if (reminder) reminder.votedFrom({ timeZone, language });
    await this.#reminders.save(reminder ?? DailyReminder.offer({ identity, timeZone, language }));
    return { offerReminder: !reminder };
  }
}

/** The player turns off the daily reminder from the settings. */
export class TurnOffDailyReminderUseCase {
  readonly #reminders: DailyReminderRepository;

  constructor(reminders: DailyReminderRepository) {
    this.#reminders = reminders;
  }

  async execute({ identity }: { readonly identity: string }): Promise<void> {
    const reminder = await this.#reminders.find(identity);
    if (!reminder) return;
    reminder.turnOff();
    await this.#reminders.save(reminder);
  }
}

/** Whether the daily reminder of the player is on, for the settings. */
export class GetDailyReminderUseCase {
  readonly #reminders: DailyReminderRepository;

  constructor(reminders: DailyReminderRepository) {
    this.#reminders = reminders;
  }

  async execute({ identity }: { readonly identity: string }): Promise<{ readonly on: boolean }> {
    return { on: (await this.#reminders.find(identity))?.isOn ?? false };
  }
}

/** The player opened a notice: the app says so when the notice opens it. */
export class RecordDailyReminderOpenedUseCase {
  readonly #reminders: DailyReminderRepository;

  constructor(reminders: DailyReminderRepository) {
    this.#reminders = reminders;
  }

  async execute({ identity }: { readonly identity: string }): Promise<void> {
    const reminder = await this.#reminders.find(identity);
    if (!reminder) return;
    reminder.opened();
    await this.#reminders.save(reminder);
  }
}
