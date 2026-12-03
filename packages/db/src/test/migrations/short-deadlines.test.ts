import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0041-sent-game-analytics';
const THIS = '0042-short-deadlines';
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

/** Test data: a sent game of a classic ambience with that deadline, sent by someone. */
async function sentGameWith(db: Kysely<Database>, id: string, hours: number): Promise<void> {
  await sql`
    insert into sent_games (
      id, sender_member_id, version, ambience, variant, adults_only, compromising_dilemmas,
      dilemma_language, new_dilemmas, rounds, deadline_hours, deadline_text, created_at
    ) values (
      ${id}, 'TestAna', 1, 'classic', 'nominal', false, false,
      'es', true, '[]'::jsonb, ${hours}, 'el viernes a las 16:00', now()
    )
  `.execute(db);
}

describe(`Migration ${THIS}`, () => {
  it('should leave a sent game of 48 hours or a week with 24, and take only 2, 8 or 24 from then on', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await sentGameWith(db, 'TestTwoDays', 48);
    await sentGameWith(db, 'TestWeek', 168);
    await sentGameWith(db, 'TestDay', 24);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows } = await sql<{ id: string; deadline_hours: number }>`
      select id, deadline_hours from sent_games order by id
    `.execute(db);
    expect(rows).toEqual([
      { id: 'TestDay', deadline_hours: 24 },
      { id: 'TestTwoDays', deadline_hours: 24 },
      { id: 'TestWeek', deadline_hours: 24 },
    ]);
    await expect(sentGameWith(db, 'TestNewTwoDays', 48)).rejects.toThrow(
      /sent_games_deadline_hours_check/,
    );
    await sentGameWith(db, 'TestTwoHours', 2);
  });
});
