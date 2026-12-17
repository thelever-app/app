import { describeDailyRequestsContract } from '@thelever-app/dilemmas/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresDailyRequests } from '../postgres-daily-requests.ts';

const database = useTestDatabase<Database>();

describeDailyRequestsContract('PostgresDailyRequests', async () => {
  await emptyTables(database.db());
  return new PostgresDailyRequests(database.db());
});
