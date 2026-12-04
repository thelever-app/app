import type { DailyAmbience, DailySchedule, ScheduledDailyDilemma } from '@thelever-app/dilemmas';
import type { Kysely, Transaction } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The lists of daily dilemmas, which the job that loads the catalog writes whole. */
export class PostgresDailySchedule implements DailySchedule {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async replace(scheduled: readonly ScheduledDailyDilemma[]): Promise<void> {
    const transaction = currentTransaction<DilemmasTables>();
    if (transaction) return replace(transaction, scheduled);
    await this.#db.transaction().execute((own) => replace(own, scheduled));
  }

  async find(day: string, ambience: DailyAmbience): Promise<string | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_dilemma_schedule')
      .select('dilemma_id')
      .where('day', '=', day)
      .where('ambience', '=', ambience)
      .executeTakeFirst();
    return row?.dilemma_id;
  }
}

async function replace(
  db: Transaction<DilemmasTables>,
  scheduled: readonly ScheduledDailyDilemma[],
): Promise<void> {
  await db.deleteFrom('daily_dilemma_schedule').execute();
  if (scheduled.length === 0) return;
  await db
    .insertInto('daily_dilemma_schedule')
    .values(
      scheduled.map(({ day, ambience, dilemmaId }) => ({ day, ambience, dilemma_id: dilemmaId })),
    )
    .execute();
}
