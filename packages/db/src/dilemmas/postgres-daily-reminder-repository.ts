import { DailyReminder, type DailyReminderRepository } from '@thelever-app/dilemmas';
import type { Kysely } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

export class PostgresDailyReminderRepository implements DailyReminderRepository {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async save(reminder: DailyReminder): Promise<void> {
    const { identity, ...row } = rowOf(reminder);
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .insertInto('daily_reminders')
      .values({ identity, ...row })
      .onConflict((conflict) => conflict.column('identity').doUpdateSet(row))
      .execute();
  }

  async find(identity: string): Promise<DailyReminder | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_reminders')
      .selectAll()
      .where('identity', '=', identity)
      .executeTakeFirst();
    return row && reminderOf(row);
  }

  async findOn(): Promise<DailyReminder[]> {
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_reminders')
      .selectAll()
      .where('endpoint', 'is not', null)
      .orderBy('identity')
      .execute();
    return rows.map(reminderOf);
  }

  async findOnWith(endpoint: string): Promise<DailyReminder[]> {
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_reminders')
      .selectAll()
      .where('endpoint', '=', endpoint)
      .execute();
    return rows.map(reminderOf);
  }

  async saveNotified(reminder: DailyReminder, endpoint: string): Promise<void> {
    const { identity, ...row } = rowOf(reminder);
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .updateTable('daily_reminders')
      .set(row)
      .where('identity', '=', identity)
      .where('endpoint', '=', endpoint)
      .execute();
  }

  async forget(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('daily_reminders')
      .where('identity', '=', identity)
      .execute();
  }
}

function rowOf(reminder: DailyReminder): DilemmasTables['daily_reminders'] {
  const snapshot = reminder.toSnapshot();
  return {
    identity: snapshot.identity,
    endpoint: snapshot.subscription?.endpoint ?? null,
    p256dh: snapshot.subscription?.keys.p256dh ?? null,
    auth: snapshot.subscription?.keys.auth ?? null,
    time_zone: snapshot.timeZone,
    language: snapshot.language,
    last_notified_on: snapshot.lastNotifiedOn,
    unopened_in_a_row: snapshot.unopenedInARow,
  };
}

function reminderOf(row: DilemmasTables['daily_reminders']): DailyReminder {
  return DailyReminder.fromSnapshot({
    identity: row.identity,
    subscription:
      row.endpoint === null
        ? null
        : { endpoint: row.endpoint, keys: { p256dh: row.p256dh!, auth: row.auth! } },
    timeZone: row.time_zone,
    language: row.language,
    lastNotifiedOn: row.last_notified_on,
    unopenedInARow: row.unopened_in_a_row,
  });
}
