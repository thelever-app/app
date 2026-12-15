import {
  describeWorldNicknameRepositoryContract,
  describeWorldPointsRepositoryContract,
} from '@thelever-app/dilemmas/contracts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresWorldNicknameRepository } from '../postgres-world-nickname-repository.ts';
import { PostgresWorldPointsRepository } from '../postgres-world-points-repository.ts';

const database = useTestDatabase<Database>();

describeWorldPointsRepositoryContract('PostgresWorldPointsRepository', async () => {
  await emptyTables(database.db());
  return new PostgresWorldPointsRepository(database.db());
});

describeWorldNicknameRepositoryContract('PostgresWorldNicknameRepository', async () => {
  await emptyTables(database.db());
  return new PostgresWorldNicknameRepository(database.db());
});
