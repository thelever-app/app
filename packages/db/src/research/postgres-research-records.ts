import { ResearchEvent } from '@thelever-app/events';
import type { ResearchRecord, ResearchRecords } from '@thelever-app/research';
import { type Kysely, sql, type Transaction } from 'kysely';
import type { ResearchTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** Rows per insert: PostgreSQL takes 65,535 parameters a statement, and each row has two. */
const ROWS_PER_INSERT = 1000;

/**
 * The dataset, one row per record. Each event goes through the contract before it is written, so
 * nothing outside its fields ever gets in, and again when it is read.
 */
export class PostgresResearchRecords implements ResearchRecords {
  readonly #db: Kysely<ResearchTables>;

  constructor(db: Kysely<ResearchTables>) {
    this.#db = db;
  }

  /** It reads nothing back: who only adds records does not need to be able to read them. */
  async add(records: readonly ResearchRecord[]): Promise<void> {
    const rows = records.map(({ event, enteredOn }) => ({
      event: JSON.stringify(ResearchEvent.parse(event)),
      entered_on: enteredOn,
    }));
    for (let from = 0; from < rows.length; from += ROWS_PER_INSERT) {
      await (currentTransaction<ResearchTables>() ?? this.#db)
        .insertInto('research.records')
        .values(rows.slice(from, from + ROWS_PER_INSERT))
        .execute();
    }
  }

  async ofPlayer(researchIds: readonly string[]): Promise<readonly ResearchRecord[]> {
    if (researchIds.length === 0) return [];
    const rows = await (currentTransaction<ResearchTables>() ?? this.#db)
      .selectFrom('research.records')
      .select(['event', sql<string>`to_char(entered_on, 'YYYY-MM-DD')`.as('entered_on')])
      .where('research_id', 'in', researchIds)
      .orderBy('id')
      .execute();
    return rows.map(({ event, entered_on }) => ({
      event: ResearchEvent.parse(event),
      enteredOn: entered_on,
    }));
  }

  async deletePlayer(researchId: string): Promise<void> {
    const transaction = currentTransaction<ResearchTables>();
    if (transaction) return deletePlayer(transaction, researchId);
    await this.#db.transaction().execute((own) => deletePlayer(own, researchId));
  }

  async deleteEnteredBefore(day: string): Promise<number> {
    const { numDeletedRows } = await (currentTransaction<ResearchTables>() ?? this.#db)
      .deleteFrom('research.records')
      .where('entered_on', '<', day)
      .executeTakeFirstOrThrow();
    return Number(numDeletedRows);
  }
}

async function deletePlayer(db: Transaction<ResearchTables>, researchId: string): Promise<void> {
  const deleted = await db
    .deleteFrom('research.records')
    .where((where) =>
      where.or([
        where('research_id', '=', researchId),
        where('about_research_id', '=', researchId),
      ]),
    )
    .returning('game')
    .execute();
  await db
    .updateTable('research.records')
    .set({ event: sql`jsonb_set(event, '{gap,researchId}', 'null')` })
    .where('gap_research_id', '=', researchId)
    .execute();
  const games = [...new Set(deleted.flatMap(({ game }) => (game === null ? [] : [game])))];
  if (games.length === 0) return;
  // What is left of a game nobody is in any more: that it was played, and its dilemmas.
  await db
    .deleteFrom('research.records as record')
    .where('record.game', 'in', games)
    .where((where) =>
      where.not(
        where.exists(
          where
            .selectFrom('research.records as ofSomeone')
            .select('ofSomeone.id')
            .whereRef('ofSomeone.game', '=', 'record.game')
            .where('ofSomeone.research_id', 'is not', null),
        ),
      ),
    )
    .execute();
}
