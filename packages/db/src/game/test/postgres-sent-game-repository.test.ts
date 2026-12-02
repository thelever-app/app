import { describeSentGameRepositoryContract } from '@thelever-app/game/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresSentGameRepository } from '../postgres-sent-game-repository.ts';

const database = useTestDatabase<Database>();

describeSentGameRepositoryContract('PostgresSentGameRepository', async () => {
  await emptyTables(database.db());
  return new PostgresSentGameRepository(database.db());
});
