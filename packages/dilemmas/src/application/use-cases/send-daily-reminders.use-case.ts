import { inLanguage, scheduledOriginal } from '../daily-dilemma-of.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyReminderRepository } from '../ports/daily-reminder-repository.port.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { LeaguesWaiting } from '../ports/leagues-waiting.port.ts';
import type { Notifier } from '../ports/notifier.port.ts';

export interface SendDailyRemindersOutput {
  readonly sent: number;
  /** The reminders turned off, after too many notices unopened or as the browser takes none. */
  readonly turnedOff: number;
  /** The notices that could not go out, which do not stop the others. */
  readonly failed: number;
}

/**
 * Runs every hour: a notice of the classic dilemma of the day, in the language of the device, to
 * every player with the daily reminder on for whom it is 19:00 and who has not voted a daily
 * dilemma that day, saying which league waits for them if one does.
 */
export class SendDailyRemindersUseCase {
  readonly #reminders: DailyReminderRepository;
  readonly #votes: DailyVoteRepository;
  readonly #schedule: DailySchedule;
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #leagues: LeaguesWaiting;
  readonly #notifier: Notifier;
  readonly #clock: Clock;

  constructor(
    reminders: DailyReminderRepository,
    votes: DailyVoteRepository,
    schedule: DailySchedule,
    dilemmaRepository: DilemmaRepository,
    leagues: LeaguesWaiting,
    notifier: Notifier,
    clock: Clock,
  ) {
    this.#reminders = reminders;
    this.#votes = votes;
    this.#schedule = schedule;
    this.#dilemmaRepository = dilemmaRepository;
    this.#leagues = leagues;
    this.#notifier = notifier;
    this.#clock = clock;
  }

  async execute(): Promise<SendDailyRemindersOutput> {
    const now = this.#clock.now();
    let sent = 0;
    let turnedOff = 0;
    let failed = 0;
    for (const reminder of await this.#reminders.findOn()) {
      const day = reminder.dayDueAt(now);
      if (day === undefined) continue;
      const voted = await this.#votes.findOf(reminder.identity);
      if (voted.some((vote) => vote.day === day)) continue;
      const original = await scheduledOriginal(
        this.#dilemmaRepository,
        this.#schedule,
        day,
        'classic',
      );
      if (!original) continue;
      const subscription = reminder.subscription!;
      if (reminder.notify(day)) {
        const read = await inLanguage(this.#dilemmaRepository, original, reminder.language);
        const outcome = await this.#notifier.send(subscription, {
          language: reminder.language,
          question: read.text,
          league: (await this.#leagues.waitingFor(reminder.identity)) ?? null,
        });
        if (outcome === 'sent') sent++;
        else if (outcome === 'gone') reminder.turnOff();
        else failed++;
      }
      if (!reminder.isOn) turnedOff++;
      await this.#reminders.saveNotified(reminder, subscription.endpoint);
    }
    return { sent, turnedOff, failed };
  }
}
