import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const THIS = '0039-requests-to-come-back';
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

describe(`Migration ${THIS}`, () => {
  it('should keep who each expelled player was, whether refused and their request, refused only if said', async () => {
    // Act
    const db = await databaseAt(THIS);

    // Assert
    const { rows } = await sql<{ column_name: string; is_nullable: string }>`
      select column_name, is_nullable from information_schema.columns
      where table_name = 'room_expelled_identities' order by column_name
    `.execute(db);
    expect(rows).toEqual([
      { column_name: 'avatar_color', is_nullable: 'YES' },
      { column_name: 'avatar_face', is_nullable: 'YES' },
      { column_name: 'identity', is_nullable: 'NO' },
      { column_name: 'nickname', is_nullable: 'YES' },
      { column_name: 'player_id', is_nullable: 'YES' },
      { column_name: 'position', is_nullable: 'NO' },
      { column_name: 'refused', is_nullable: 'NO' },
      { column_name: 'requested_at', is_nullable: 'YES' },
      { column_name: 'room_id', is_nullable: 'NO' },
      { column_name: 'seen_at', is_nullable: 'YES' },
    ]);
  });
});
