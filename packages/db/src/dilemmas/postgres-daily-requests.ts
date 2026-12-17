import type { DailyRequestKind, DailyRequests } from '@thelever-app/dilemmas';
import { type Kysely, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

export class PostgresDailyRequests implements DailyRequests {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  /** One statement, so requests at once in several instances never count past the limit. */
  async take(
    identity: string,
    kind: DailyRequestKind,
    day: string,
    limit: number,
  ): Promise<boolean> {
    if (limit <= 0) return false;
    const counted = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .insertInto('daily_requests')
      .values({ identity, kind, day, count: 1 })
      .onConflict((conflict) =>
        conflict
          .columns(['identity', 'kind', 'day'])
          .doUpdateSet({ count: sql`daily_requests.count + 1` })
          .where('daily_requests.count', '<', limit),
      )
      .returning('count')
      .executeTakeFirst();
    return counted !== undefined;
  }

  async forgetBefore(day: string): Promise<number> {
    const { numDeletedRows } = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('daily_requests')
      .where('day', '<', day)
      .executeTakeFirstOrThrow();
    return Number(numDeletedRows);
  }

  async forgetOf(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('daily_requests')
      .where('identity', '=', identity)
      .execute();
  }
}
