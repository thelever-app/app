import { describeLeagueRepositoryContract } from '@thelever-app/game/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresLeagueDayRepository } from '../postgres-league-day-repository.ts';
import { PostgresLeagueRepository } from '../postgres-league-repository.ts';

const database = useTestDatabase<Database>();

describeLeagueRepositoryContract('PostgresLeagueRepository', async () => {
  await emptyTables(database.db());
  return {
    leagues: new PostgresLeagueRepository(database.db()),
    days: new PostgresLeagueDayRepository(database.db()),
  };
});
