import type { DailyReminderRepository } from '../../application/ports/daily-reminder-repository.port.ts';
import { DailyReminder, type DailyReminderSnapshot } from '../../domain/entities/daily-reminder.ts';

export class InMemoryDailyReminderRepository implements DailyReminderRepository {
  readonly #reminders = new Map<string, DailyReminderSnapshot>();

  async save(reminder: DailyReminder): Promise<void> {
    this.#reminders.set(reminder.identity, reminder.toSnapshot());
  }

  async find(identity: string): Promise<DailyReminder | undefined> {
    const snapshot = this.#reminders.get(identity);
    return snapshot && DailyReminder.fromSnapshot(snapshot);
  }

  async findOn(): Promise<DailyReminder[]> {
    return [...this.#reminders.values()]
      .filter(({ subscription }) => subscription !== null)
      .map((snapshot) => DailyReminder.fromSnapshot(snapshot));
  }

  async forget(identity: string): Promise<void> {
    this.#reminders.delete(identity);
  }
}
