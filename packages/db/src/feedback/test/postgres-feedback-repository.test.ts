import { describeFeedbackRepositoryContract } from '@thelever-app/feedback/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresFeedbackRepository } from '../postgres-feedback-repository.ts';

const database = useTestDatabase<Database>();

describeFeedbackRepositoryContract('PostgresFeedbackRepository', async () => {
  await emptyTables(database.db());
  return new PostgresFeedbackRepository(database.db());
});
