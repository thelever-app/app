import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0062-daily-requests';
const THIS = '0063-dilemma-plays';
const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** An empty database of its own, migrated up to `migration`. */
async function databaseAt(migration: string): Promise<Kysely<Database>> {
  const name = `thelever_test_${randomUUID().replaceAll('-', '')}`;
  await onServer((quote) => `CREATE DATABASE ${quote(name)}`);
  const { db, close } = await openDatabase<Database>(
    { kind: 'url', url: urlOf(name) },
    { maxConnections: 2, logger: new ConsoleLogger() },
  );
  cleanups.push(async () => {
    await close();
    await onServer((quote) => `DROP DATABASE IF EXISTS ${quote(name)} WITH (FORCE)`);
  });
  await migrateTo(db, migration);
  return db;
}

describe(THIS, () => {
  it('should keep the plays of the private dilemmas as plays of the dilemmas', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await sql`
      insert into private_dilemma_plays (game_id, dilemma_id, version, positions, reactions)
      values ('TestGameId', 'TestDilemmaId', 2, '{0,1}', '{😮}')
    `.execute(db);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const rows = await db
      .selectFrom('dilemma_plays')
      .select(['game_id', 'dilemma_id', 'version', 'positions', 'reactions'])
      .execute();
    expect(rows).toEqual([
      {
        game_id: 'TestGameId',
        dilemma_id: 'TestDilemmaId',
        version: 2,
        positions: [0, 1],
        reactions: ['😮'],
      },
    ]);
  });
});
