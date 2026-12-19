import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0063-dilemma-plays';
const THIS = '0064-feedback-improvements';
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
  it('should keep the feedback given before with no improvements', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await sql`
      insert into feedback (id, identity, given_at, rating, comment, moment, language)
      values ('TestFeedbackId', 'TestIdentity', now(), 5, null, 'game-end', 'es')
    `.execute(db);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const rows = await db.selectFrom('feedback').select(['id', 'improvements']).execute();
    expect(rows).toEqual([{ id: 'TestFeedbackId', improvements: [] }]);
  });

  it('should refuse an improvement that is not one of the list', async () => {
    // Arrange
    const db = await databaseAt(THIS);

    // Act
    const inserting = sql`
      insert into feedback (id, identity, given_at, rating, improvements, moment, language)
      values ('TestFeedbackId', 'TestIdentity', now(), 5, '{everything}', 'game-end', 'es')
    `.execute(db);

    // Assert
    await expect(inserting).rejects.toThrow(/feedback_improvements_check/);
  });
});
