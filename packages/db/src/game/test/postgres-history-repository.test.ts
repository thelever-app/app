import { describeHistoryRepositoryContract } from '@thelever-app/game/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresHistoryRepository } from '../postgres-history-repository.ts';

const database = useTestDatabase<Database>();

describeHistoryRepositoryContract('PostgresHistoryRepository', async () => {
  await emptyTables(database.db());
  return new PostgresHistoryRepository(database.db());
});
