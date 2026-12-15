import { describe, expect, it } from 'vitest';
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

describe('PostgresWorldPointsRepository, on a busy day', () => {
  it('should keep the points of more players than one statement of PostgreSQL takes', async () => {
    await emptyTables(database.db());
    const points = new PostgresWorldPointsRepository(database.db());
    const scored = Array.from({ length: 17_000 }, (_, n) => ({
      identity: `TestIdentity${n}`,
      day: '2026-12-14',
      ambience: 'classic' as const,
      points: n % 101,
    }));

    await points.keep(scored);

    const { players } = await points.standings({
      ambience: 'classic',
      week: '2026-12-14',
      identity: 'TestIdentity0',
      upTo: 0,
    });
    expect(players).toBe(17_000);
  });
});
