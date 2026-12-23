import type { BlockedCreators, Rejection } from '@thelever-app/dilemmas';
import type { Kysely } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The players the curation team blocked from creating dilemmas, a row each with its reasons. */
export class PostgresBlockedCreators implements BlockedCreators {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async find(identity: string): Promise<Rejection | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('blocked_creators')
      .select(['facts', 'rule', 'decided_at'])
      .where('identity', '=', identity)
      .executeTakeFirst();
    return row && { facts: row.facts, rule: row.rule, decidedAt: row.decided_at };
  }

  async block(identity: string, { facts, rule, decidedAt }: Rejection): Promise<void> {
    const reasons = { facts: JSON.stringify(facts), rule, decided_at: decidedAt };
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .insertInto('blocked_creators')
      .values({ identity, ...reasons })
      .onConflict((conflict) => conflict.column('identity').doUpdateSet(reasons))
      .execute();
  }

  async unblock(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('blocked_creators')
      .where('identity', '=', identity)
      .execute();
  }
}
