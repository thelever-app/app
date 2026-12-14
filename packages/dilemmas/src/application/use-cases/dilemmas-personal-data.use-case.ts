import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';
import type { DailyReminderRepository } from '../ports/daily-reminder-repository.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

/**
 * What Dilemmas keeps of a player: the marks of the dilemmas they voted alone, never the option,
 * their votes to the daily dilemmas while they are kept and their daily reminder.
 */
export interface DilemmasData {
  readonly votedAlone: readonly { readonly dilemmaId: string; readonly version: number }[];
  readonly dailyVotes: readonly {
    readonly day: string;
    readonly ambience: string;
    readonly dilemmaId: string;
    readonly version: number;
    /** The position of the option voted, from 0. */
    readonly position: number;
    /** The share predicted for each option, by its position; null for a vote given in a league. */
    readonly worldPrediction: readonly number[] | null;
  }[];
  /** Once offered, with where its notices go while it is on. */
  readonly dailyReminder: {
    readonly on: boolean;
    readonly subscription: PushSubscriptionSnapshot | null;
    readonly timeZone: string;
    readonly language: string;
    readonly lastNotifiedOn: string | null;
  } | null;
}

export interface ExportDilemmasData {
  execute(identity: string): Promise<DilemmasData | undefined>;
}

export class ExportDilemmasDataUseCase implements ExportDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;
  readonly #reminders: DailyReminderRepository;

  constructor(
    worldResults: WorldResultRepository,
    dailyVotes: DailyVoteRepository,
    reminders: DailyReminderRepository,
  ) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
    this.#reminders = reminders;
  }

  async execute(identity: string): Promise<DilemmasData | undefined> {
    const votedAlone = await this.#worldResults.receiptsOf(identity);
    const dailyVotes = (await this.#dailyVotes.findOf(identity)).map(
      ({ day, ambience, dilemmaId, version, position, worldPrediction }) => ({
        day,
        ambience,
        dilemmaId,
        version,
        position,
        worldPrediction,
      }),
    );
    const reminder = (await this.#reminders.find(identity))?.toSnapshot();
    const dailyReminder = reminder
      ? {
          on: reminder.subscription !== null,
          subscription: reminder.subscription,
          timeZone: reminder.timeZone,
          language: reminder.language,
          lastNotifiedOn: reminder.lastNotifiedOn,
        }
      : null;
    return votedAlone.length === 0 && dailyVotes.length === 0 && !dailyReminder
      ? undefined
      : { votedAlone, dailyVotes, dailyReminder };
  }
}

/**
 * Deleting the data of a player forgets which dilemmas they voted alone, their votes to the daily
 * dilemmas and their daily reminder; the world result keeps the answers.
 */
export interface EraseDilemmasData {
  execute(identity: string): Promise<void>;
}

export class EraseDilemmasDataUseCase implements EraseDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;
  readonly #reminders: DailyReminderRepository;

  constructor(
    worldResults: WorldResultRepository,
    dailyVotes: DailyVoteRepository,
    reminders: DailyReminderRepository,
  ) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
    this.#reminders = reminders;
  }

  async execute(identity: string): Promise<void> {
    await this.#worldResults.forgetReceiptsOf(identity);
    await this.#dailyVotes.forgetOf(identity);
    await this.#reminders.forget(identity);
  }
}
