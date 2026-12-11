import { describeAccountRepositoryContract } from '@thelever-app/identity/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresAccountRepository } from '../postgres-account-repository.ts';

const database = useTestDatabase<Database>();

describeAccountRepositoryContract('PostgresAccountRepository', async () => {
  await emptyTables(database.db());
  return new PostgresAccountRepository(database.db());
});
