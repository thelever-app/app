import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';

/** A daily dilemma the curation team scheduled: the original dilemma of that day and ambience. */
export interface ScheduledDailyDilemma {
  /** `YYYY-MM-DD`: the same dilemma on that date everywhere, each one from their own midnight. */
  readonly day: string;
  readonly ambience: DailyAmbience;
  readonly dilemmaId: string;
}

/** The lists of daily dilemmas, as the curation team keeps them in the catalog. */
export interface DailySchedule {
  /** Makes those the whole schedule: whatever the team no longer schedules goes. */
  replace(scheduled: readonly ScheduledDailyDilemma[]): Promise<void>;
  /** The dilemma of that day and ambience, if the team scheduled one. */
  find(day: string, ambience: DailyAmbience): Promise<string | undefined>;
}
