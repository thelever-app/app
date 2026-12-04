import type {
  DailySchedule,
  ScheduledDailyDilemma,
} from '../../application/ports/daily-schedule.port.ts';
import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';

export class InMemoryDailySchedule implements DailySchedule {
  #scheduled: readonly ScheduledDailyDilemma[] = [];

  async replace(scheduled: readonly ScheduledDailyDilemma[]): Promise<void> {
    this.#scheduled = scheduled.map((entry) => ({ ...entry }));
  }

  async find(day: string, ambience: DailyAmbience): Promise<string | undefined> {
    return this.#scheduled.find((entry) => entry.day === day && entry.ambience === ambience)
      ?.dilemmaId;
  }

  /** What it holds, for the tests to see. */
  scheduled(): readonly ScheduledDailyDilemma[] {
    return this.#scheduled;
  }
}
