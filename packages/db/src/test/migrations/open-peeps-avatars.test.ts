import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0051-history';
const THIS = '0053-open-peeps-avatars';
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

/** Ana in her lobby with the face 7, and a ranking of the history that lost one of its players. */
async function keptBefore(db: Kysely<Database>): Promise<void> {
  await db.transaction().execute(async (trx) => {
    await sql`
      insert into rooms (id, code, host_player_id, version, variant, adults_only,
        dilemma_language, time_per_dilemma_seconds, new_dilemmas, last_connected_at,
        played_dilemma_ids, compromising_dilemmas)
      values ('TestRoom', 'K7M2Q', 'TestAna', 0, 'nominal', false, 'es', 60, true, now(), '{}',
        false)
    `.execute(trx);
    await sql`
      insert into room_players (id, room_id, position, nickname, identity, avatar_face, avatar_color,
        played_dilemma_ids, under_eighteen)
      values ('TestAna', 'TestRoom', 0, 'Ana', 'TestAnaIdentity', 'face-07', 'teal', '{}', false)
    `.execute(trx);
    await sql`
      insert into history_entries (identity, game_id, played_at, variant, player_count, player_id,
        position, dilemmas)
      values ('TestAnaIdentity', 'TestGame', now(), 'nominal', 2, 'TestAna', 1, '[]')
    `.execute(trx);
    await sql`
      insert into history_ranking (identity, game_id, player_id, rank, position, nickname,
        avatar_face, avatar_color)
      values ('TestAnaIdentity', 'TestGame', 'TestAna', 0, 1, 'Ana', 'face-07', 'teal'),
        ('TestAnaIdentity', 'TestGame', 'TestLuis', 1, 2, null, '', '')
    `.execute(trx);
  });
}

/** Luis joining the lobby of Ana with that face, that hair and that colour. */
async function luisJoinsWith(
  db: Kysely<Database>,
  face: string,
  hair: string,
  color = 'coral',
): Promise<void> {
  await sql`
    insert into room_players (id, room_id, position, nickname, identity, avatar_face, avatar_hair,
      avatar_color, played_dilemma_ids, under_eighteen)
    values ('TestLuis', 'TestRoom', 1, 'Luis', 'TestLuisIdentity', ${face}, ${hair}, ${color}, '{}',
      false)
  `.execute(db);
}

describe(THIS, () => {
  it('should give every avatar kept the hair with the number of its face, and an empty face none', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await keptBefore(db);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows: players } = await sql<{ avatar_hair: string }>`
      select avatar_hair from room_players
    `.execute(db);
    expect(players).toEqual([{ avatar_hair: 'hair-07' }]);
    const { rows: ranking } = await sql<{ avatar_hair: string }>`
      select avatar_hair from history_ranking order by rank
    `.execute(db);
    expect(ranking).toEqual([{ avatar_hair: 'hair-07' }, { avatar_hair: '' }]);
  });

  it('should let a player of a room have the face 30 and the hair 60, and no face or hair after them', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await keptBefore(db);
    await migrateTo(db, THIS);

    // Act & Assert
    await expect(luisJoinsWith(db, 'face-31', 'hair-01')).rejects.toThrow(
      'room_players_avatar_face',
    );
    await expect(luisJoinsWith(db, 'face-01', 'hair-61')).rejects.toThrow(
      'room_players_avatar_hair',
    );
    await luisJoinsWith(db, 'face-30', 'hair-60');
  });

  it('should give every colour kept its vivid name, and an empty colour none', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await keptBefore(db);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const { rows: players } = await sql<{ avatar_color: string }>`
      select avatar_color from room_players
    `.execute(db);
    expect(players).toEqual([{ avatar_color: 'turquoise' }]);
    const { rows: ranking } = await sql<{ avatar_color: string }>`
      select avatar_color from history_ranking order by rank
    `.execute(db);
    expect(ranking).toEqual([{ avatar_color: 'turquoise' }, { avatar_color: '' }]);
  });

  it('should let a player of a room have the pink colour, and none of the old ones', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await keptBefore(db);
    await migrateTo(db, THIS);

    // Act & Assert
    await expect(luisJoinsWith(db, 'face-01', 'hair-01', 'stone')).rejects.toThrow(
      'room_players_avatar_color',
    );
    await luisJoinsWith(db, 'face-01', 'hair-01', 'pink');
  });
});
