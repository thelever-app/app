import { describeResearchRecords } from '@thelever-app/research/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresResearchRecords } from '../postgres-research-records.ts';

const database = useTestDatabase<Database>();

describeResearchRecords('PostgresResearchRecords', async () => {
  await emptyTables(database.db());
  return {
    records: new PostgresResearchRecords(database.db()),
    eventsKept: async () => {
      const rows = await database
        .db()
        .selectFrom('research.records')
        .select('event')
        .orderBy('id')
        .execute();
      return rows.map(({ event }) => event);
    },
  };
});
