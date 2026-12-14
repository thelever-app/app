import type { DailyReminder } from '../../domain/entities/daily-reminder.ts';

export interface DailyReminderRepository {
  save(reminder: DailyReminder): Promise<void>;
  /** The daily reminder of that identity, once it has been offered to it. */
  find(identity: string): Promise<DailyReminder | undefined>;
  /** Every daily reminder that is on. */
  findOn(): Promise<DailyReminder[]>;
  /** The daily reminders on with that browser, as after signing out on it. */
  findOnWith(endpoint: string): Promise<DailyReminder[]>;
  /**
   * Saves what sending a notice changed in the reminder, only while it is still kept on with the
   * browser the notice went to: the player may have turned it off or erased it meanwhile.
   */
  saveNotified(reminder: DailyReminder, endpoint: string): Promise<void>;
  /** Forgets the daily reminder of that identity, if it has one. */
  forget(identity: string): Promise<void>;
}
