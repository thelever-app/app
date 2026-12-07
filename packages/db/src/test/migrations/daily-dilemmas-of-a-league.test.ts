import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0048-world-prediction-by-option';
const THIS = '0049-daily-dilemmas-of-a-league';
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
  it('should keep each league playing the daily dilemma of its ambience, with its days', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    for (const [id, ambience] of [
      ['TestClassicLeague', 'classic'],
      ['TestSpicyLeague', 'spicy'],
    ] as const) {
      await sql`
        insert into leagues (id, name, ambience, time_zone, founder_member_id, founded_at, version)
        values (${id}, 'Los del insti', ${ambience}, 'Europe/Madrid', 'ana', now(), 1)
      `.execute(db);
      await sql`
        insert into league_days
          (league_id, day, time_zone, dilemma_id, dilemma_version, option_ids, closed_at, version)
        values (${id}, '2026-12-06', 'Europe/Madrid', 'TestDilemmaId', 1, array['a', 'b'], now(), 3)
      `.execute(db);
      await sql`
        insert into league_day_answers (league_id, day, member_id, position, vote, answered_at)
        values (${id}, '2026-12-06', 'ana', 0, 'a', now())
      `.execute(db);
      await sql`
        insert into league_day_predictions (league_id, day, member_id, position, player_id, vote)
        values (${id}, '2026-12-06', 'ana', 0, 'luis', 'b')
      `.execute(db);
      await sql`
        insert into league_day_points (league_id, day, member_id, points)
        values (${id}, '2026-12-06', 'ana', 55)
      `.execute(db);
      await sql`
        insert into league_day_reports (league_id, day, member_id, position)
        values (${id}, '2026-12-06', 'ana', 0)
      `.execute(db);
    }

    // Act
    await migrateTo(db, THIS);

    // Assert
    expect(
      await db.selectFrom('leagues').select(['id', 'daily_dilemmas']).orderBy('id').execute(),
    ).toEqual([
      { id: 'TestClassicLeague', daily_dilemmas: ['classic'] },
      { id: 'TestSpicyLeague', daily_dilemmas: ['spicy'] },
    ]);
    for (const table of [
      'league_days',
      'league_day_answers',
      'league_day_predictions',
      'league_day_points',
      'league_day_reports',
    ] as const) {
      expect(
        await db.selectFrom(table).select(['league_id', 'ambience']).orderBy('league_id').execute(),
      ).toEqual([
        { league_id: 'TestClassicLeague', ambience: 'classic' },
        { league_id: 'TestSpicyLeague', ambience: 'spicy' },
      ]);
    }
  });

  it('should keep a day of the league for each daily dilemma, deleted with what hangs from it', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await sql`
      insert into leagues
        (id, name, daily_dilemmas, time_zone, founder_member_id, founded_at, version)
      values ('TestLeague', 'Los del insti', array['classic', 'spicy'], 'Europe/Madrid', 'ana', now(), 1)
    `.execute(db);
    for (const ambience of ['classic', 'spicy']) {
      await sql`
        insert into league_days
          (league_id, day, ambience, time_zone, dilemma_id, dilemma_version, option_ids, version)
        values ('TestLeague', '2026-12-06', ${ambience}, 'Europe/Madrid', 'TestDilemmaId', 1,
          array['a', 'b'], 1)
      `.execute(db);
      await sql`
        insert into league_day_answers
          (league_id, day, ambience, member_id, position, vote, answered_at)
        values ('TestLeague', '2026-12-06', ${ambience}, 'ana', 0, 'a', now())
      `.execute(db);
    }

    // Act
    await sql`delete from league_days where ambience = 'spicy'`.execute(db);

    // Assert
    expect(await db.selectFrom('league_day_answers').select('ambience').execute()).toEqual([
      { ambience: 'classic' },
    ]);
    await expect(
      sql`update leagues set daily_dilemmas = array[]::text[]`.execute(db),
    ).rejects.toThrow();
  });
});
