import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0064-feedback-improvements';
const THIS = '0065-revealed-early-by';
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

/** A game on the reveal of its first round, revealed by what is given. */
async function gameRevealedBy(db: Kysely<Database>, revealedBy: string): Promise<void> {
  // In one transaction: the room and its host refer to each other.
  await db.transaction().execute(async (trx) => {
    await sql`
      insert into rooms (id, host_player_id, version, code, variant, adults_only,
        dilemma_language, time_per_dilemma_seconds, new_dilemmas, last_connected_at,
        played_dilemma_ids, compromising_dilemmas)
      values ('TestRoom', 'TestAna', 1, 'K7M2Q', 'nominal', false, 'es', 60, true, now(), '{}',
        false)
    `.execute(trx);
    await sql`
      insert into room_players (id, room_id, position, nickname, identity, avatar_face,
        avatar_hair, avatar_color, played_dilemma_ids, under_eighteen)
      values ('TestAna', 'TestRoom', 0, 'Ana', 'TestAnaIdentity', 'face-01', 'hair-01',
        'turquoise', '{}', false)
    `.execute(trx);
    await sql`
      insert into games (id, room_id, version, variant, dilemma_language,
        time_per_dilemma_seconds, round_position, round_phase, round_started_at, round_ends_at,
        round_revealed_by, ambience)
      values ('TestGame', 'TestRoom', 1, 'nominal', 'es', 60, 0, 'reveal', now(),
        now() + interval '1 minute', ${revealedBy}, 'classic')
    `.execute(trx);
  });
}

describe(`Migration ${THIS}`, () => {
  it('should keep a dilemma the host revealed as revealed early, by nobody named', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await gameRevealedBy(db, 'host');

    // Act
    await migrateTo(db, THIS);

    // Assert
    const game = await db
      .selectFrom('games')
      .select(['round_revealed_by', 'round_revealed_early_by'])
      .executeTakeFirstOrThrow();
    expect(game).toEqual({ round_revealed_by: 'early', round_revealed_early_by: null });
  });

  it('should keep who revealed a dilemma early', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await gameRevealedBy(db, 'time');

    // Act
    await db
      .updateTable('games')
      .set({ round_revealed_by: 'early', round_revealed_early_by: 'TestAna' })
      .execute();

    // Assert
    const game = await db
      .selectFrom('games')
      .select('round_revealed_early_by')
      .executeTakeFirstOrThrow();
    expect(game.round_revealed_early_by).toBe('TestAna');
  });

  it('should turn down a player who revealed a dilemma the time revealed', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await gameRevealedBy(db, 'time');

    // Act
    const naming = sql`update games set round_revealed_early_by = 'TestAna'`.execute(db);

    // Assert
    await expect(naming).rejects.toThrow(/games_round_revealed_early_by/);
  });

  it('should no longer take a dilemma revealed by the host', async () => {
    // Arrange
    const db = await databaseAt(THIS);

    // Act
    const revealing = gameRevealedBy(db, 'host');

    // Assert
    await expect(revealing).rejects.toThrow(/games_round_revealed_by/);
  });
});
