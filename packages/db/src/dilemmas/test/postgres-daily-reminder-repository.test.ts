import { describeDailyReminderRepositoryContract } from '@thelever-app/dilemmas/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresDailyReminderRepository } from '../postgres-daily-reminder-repository.ts';

const database = useTestDatabase<Database>();

describeDailyReminderRepositoryContract('PostgresDailyReminderRepository', async () => {
  await emptyTables(database.db());
  return new PostgresDailyReminderRepository(database.db());
});
