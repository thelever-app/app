import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0057-world-ranking';
const THIS = '0058-four-ambiences';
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

const CODES = ['K7M2Q', 'K7M2R', 'K7M2S', 'K7M2T', 'K7M2U', 'K7M2V', 'K7M2W'];
let rooms = 0;

/** Test data: a room with a game that recorded that ambience. */
async function gameOf(db: Kysely<Database>, id: string, ambience: string): Promise<void> {
  const code = CODES[rooms++ % CODES.length]!;
  // In one transaction: the room and its host refer to each other.
  await db.transaction().execute(async (trx) => {
    await sql`
      insert into rooms (id, host_player_id, version, code, variant, adults_only,
        dilemma_language, time_per_dilemma_seconds, new_dilemmas, last_connected_at,
        played_dilemma_ids, compromising_dilemmas)
      values (${`${id}Room`}, ${`${id}Ana`}, 1, ${code}, 'anonymous', true,
        'es', 60, true, now(), '{}', true)
    `.execute(trx);
    await sql`
      insert into room_players (id, room_id, position, nickname, identity, avatar_face,
        avatar_hair, avatar_color, played_dilemma_ids, under_eighteen)
      values (${`${id}Ana`}, ${`${id}Room`}, 0, 'Ana', ${`${id}Identity`}, 'face-01', 'hair-01',
        'turquoise', '{}', false)
    `.execute(trx);
    await sql`
      insert into games (id, room_id, version, variant, dilemma_language,
        time_per_dilemma_seconds, round_position, round_phase, round_started_at, round_ends_at,
        round_revealed_by, ambience)
      values (${id}, ${`${id}Room`}, 1, 'anonymous', 'es', 60, 0, 'reveal',
        now(), now() + interval '1 minute', 'host', ${ambience})
    `.execute(trx);
  });
}

/** Test data: a sent game that recorded that ambience. */
async function sentGameOf(db: Kysely<Database>, id: string, ambience: string): Promise<void> {
  await sql`
    insert into sent_games (
      id, sender_member_id, version, ambience, variant, adults_only, compromising_dilemmas,
      dilemma_language, new_dilemmas, rounds, deadline_hours, deadline_text, created_at
    ) values (
      ${id}, 'TestAna', 1, ${ambience}, 'anonymous', false, true,
      'es', true, '[]'::jsonb, 72, 'el viernes a las 18:00', now()
    )
  `.execute(db);
}

describe(`Migration ${THIS}`, () => {
  it('should make Spicy no filter every game and sent game recorded as No filter, and leave the rest', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await gameOf(db, 'TestGameNoFilter', 'no-filter');
    await gameOf(db, 'TestGameSpicy', 'spicy');
    await sentGameOf(db, 'TestSentNoFilter', 'no-filter');
    await sentGameOf(db, 'TestSentCustom', 'custom');

    // Act
    await migrateTo(db, THIS);

    // Assert
    const games = await sql<{ id: string; ambience: string }>`
      select id, ambience from games order by id
    `.execute(db);
    const sentGames = await sql<{ id: string; ambience: string }>`
      select id, ambience from sent_games order by id
    `.execute(db);
    expect(games.rows).toEqual([
      { id: 'TestGameNoFilter', ambience: 'spicy-no-filter' },
      { id: 'TestGameSpicy', ambience: 'spicy' },
    ]);
    expect(sentGames.rows).toEqual([
      { id: 'TestSentCustom', ambience: 'custom' },
      { id: 'TestSentNoFilter', ambience: 'spicy-no-filter' },
    ]);
  });

  it('should take the four ambiences or custom, and No filter no more', async () => {
    // Arrange
    const db = await databaseAt(THIS);

    // Act
    for (const ambience of ['classic', 'classic-no-filter', 'spicy', 'spicy-no-filter', 'custom']) {
      await gameOf(db, `TestGame${ambience}`, ambience);
      await sentGameOf(db, `TestSent${ambience}`, ambience);
    }

    // Assert
    await expect(gameOf(db, 'TestGameOld', 'no-filter')).rejects.toThrow(/games_ambience_check/);
    await expect(sentGameOf(db, 'TestSentOld', 'no-filter')).rejects.toThrow(
      /sent_games_ambience_check/,
    );
  });
});
