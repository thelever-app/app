import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0073-who-did-not-answer-a-league-day';
const THIS = '0074-time-per-dilemma';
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

/** Test data: a room with that time per dilemma, and a game of it that started with the same. */
async function roomWith(db: Kysely<Database>, id: string, code: string, seconds: number) {
  // In one transaction: the room and its host refer to each other.
  await db.transaction().execute(async (trx) => {
    await sql`
      insert into rooms (id, host_player_id, version, code, variant, adults_only,
        dilemma_language, time_per_dilemma_seconds, new_dilemmas, last_connected_at,
        played_dilemma_ids, compromising_dilemmas)
      values (${id}, ${`${id}Ana`}, 1, ${code}, 'nominal', false, 'es', ${seconds}, true, now(),
        '{}', false)
    `.execute(trx);
    await sql`
      insert into room_players (id, room_id, position, nickname, identity, avatar_face,
        avatar_hair, avatar_color, played_dilemma_ids, under_eighteen)
      values (${`${id}Ana`}, ${id}, 0, 'Ana', ${`${id}AnaIdentity`}, 'face-01', 'hair-01',
        'turquoise', '{}', false)
    `.execute(trx);
    await sql`
      insert into games (id, room_id, version, variant, dilemma_language,
        time_per_dilemma_seconds, round_position, round_phase, round_started_at, round_ends_at,
        ambience)
      values (${`${id}Game`}, ${id}, 1, 'nominal', 'es', ${seconds}, 0, 'decision', now(),
        now() + ${seconds} * interval '1 second', 'classic')
    `.execute(trx);
  });
}

describe(`Migration ${THIS}`, () => {
  it('should give the rooms of 30 seconds 45, and those of 60, 90', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await roomWith(db, 'TestRoom30', 'K7M2A', 30);
    await roomWith(db, 'TestRoom45', 'K7M2B', 45);
    await roomWith(db, 'TestRoom60', 'K7M2C', 60);
    await roomWith(db, 'TestRoom90', 'K7M2D', 90);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows } = await sql`
      select id, time_per_dilemma_seconds as seconds from rooms order by id
    `.execute(db);
    expect(rows).toEqual([
      { id: 'TestRoom30', seconds: 45 },
      { id: 'TestRoom45', seconds: 45 },
      { id: 'TestRoom60', seconds: 90 },
      { id: 'TestRoom90', seconds: 90 },
    ]);
  });

  it('should leave the games with the time they started with', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await roomWith(db, 'TestRoom30', 'K7M2A', 30);
    await roomWith(db, 'TestRoom60', 'K7M2C', 60);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows } = await sql`
      select id, time_per_dilemma_seconds as seconds from games order by id
    `.execute(db);
    expect(rows).toEqual([
      { id: 'TestRoom30Game', seconds: 30 },
      { id: 'TestRoom60Game', seconds: 60 },
    ]);
  });

  it('should take rooms and games of 120 and 180 seconds', async () => {
    // Arrange
    const db = await databaseAt(THIS);

    // Act
    await roomWith(db, 'TestRoom120', 'K7M2A', 120);
    await roomWith(db, 'TestRoom180', 'K7M2B', 180);

    // Assert
    const { rows } = await sql`
      select time_per_dilemma_seconds as seconds from games order by seconds
    `.execute(db);
    expect(rows).toEqual([{ seconds: 120 }, { seconds: 180 }]);
  });

  it.each([30, 60])('should no longer take a room of %i seconds', async (seconds) => {
    // Arrange
    const db = await databaseAt(THIS);

    // Act
    const saving = roomWith(db, 'TestRoom', 'K7M2A', seconds);

    // Assert
    await expect(saving).rejects.toThrow(/rooms_time_per_dilemma/);
  });
});
