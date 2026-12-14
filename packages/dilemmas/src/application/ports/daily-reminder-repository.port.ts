import type { DailyReminder } from '../../domain/entities/daily-reminder.ts';

export interface DailyReminderRepository {
  save(reminder: DailyReminder): Promise<void>;
  /** The daily reminder of that identity, once it has been offered to it. */
  find(identity: string): Promise<DailyReminder | undefined>;
  /** Every daily reminder that is on. */
  findOn(): Promise<DailyReminder[]>;
  /** Forgets the daily reminder of that identity, if it has one. */
  forget(identity: string): Promise<void>;
}
