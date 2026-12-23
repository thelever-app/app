import { describeBlockedCreatorsContract } from '@thelever-app/dilemmas/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresBlockedCreators } from '../postgres-blocked-creators.ts';

const database = useTestDatabase<Database>();

describeBlockedCreatorsContract('PostgresBlockedCreators', async () => {
  await emptyTables(database.db());
  return new PostgresBlockedCreators(database.db());
});
