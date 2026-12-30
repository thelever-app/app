import { describeResearchConsentRepositoryContract } from '@thelever-app/consent/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresResearchConsentRepository } from '../postgres-research-consent-repository.ts';

const database = useTestDatabase<Database>();

describeResearchConsentRepositoryContract('PostgresResearchConsentRepository', async () => {
  await emptyTables(database.db());
  return new PostgresResearchConsentRepository(database.db());
});
