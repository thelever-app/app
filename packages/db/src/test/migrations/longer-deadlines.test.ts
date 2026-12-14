import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0055-daily-reminders';
const THIS = '0056-longer-deadlines';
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

/** Test data: a sent game of a classic ambience with that deadline, sent by someone that long ago. */
async function sentGameWith(
  db: Kysely<Database>,
  id: string,
  hours: number,
  hoursAgo = 0,
): Promise<void> {
  await sql`
    insert into sent_games (
      id, sender_member_id, version, ambience, variant, adults_only, compromising_dilemmas,
      dilemma_language, new_dilemmas, rounds, deadline_hours, deadline_text, created_at
    ) values (
      ${id}, 'TestAna', 1, 'classic', 'nominal', false, false,
      'es', true, '[]'::jsonb, ${hours}, 'hoy a las 18:00',
      now() - ${hoursAgo} * interval '1 hour'
    )
  `.execute(db);
}

describe(`Migration ${THIS}`, () => {
  it('should leave a sent game of 2 or 8 hours with 24, and take only 24 hours, 3 days or a week from then on', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await sentGameWith(db, 'TestTwoHours', 2, 1);
    await sentGameWith(db, 'TestEightHours', 8);
    await sentGameWith(db, 'TestDay', 24);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows } = await sql<{ id: string; deadline_hours: number }>`
      select id, deadline_hours from sent_games order by id
    `.execute(db);
    expect(rows).toEqual([
      { id: 'TestDay', deadline_hours: 24 },
      { id: 'TestEightHours', deadline_hours: 24 },
      { id: 'TestTwoHours', deadline_hours: 24 },
    ]);
    await expect(sentGameWith(db, 'TestNewEightHours', 8)).rejects.toThrow(
      /sent_games_deadline_hours_check/,
    );
    await sentGameWith(db, 'TestThreeDays', 72);
    await sentGameWith(db, 'TestWeek', 168);
  });

  it('should record as closed by its deadline, when it ended, a game whose deadline ended before', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await sentGameWith(db, 'TestEnded', 2, 3);
    await sentGameWith(db, 'TestOpen', 8, 3);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows } = await sql<{
      id: string;
      closed_by: string | null;
      closed_after: string | null;
    }>`
      select id, closed_by, (closed_at - created_at)::text as closed_after
      from sent_games order by id
    `.execute(db);
    expect(rows).toEqual([
      { id: 'TestEnded', closed_by: 'deadline', closed_after: '02:00:00' },
      { id: 'TestOpen', closed_by: null, closed_after: null },
    ]);
  });
});
