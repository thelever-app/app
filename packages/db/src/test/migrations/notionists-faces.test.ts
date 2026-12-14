import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const THIS = '0054-notionists-faces';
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

/** Ana in her lobby, alone. */
async function anaHosts(db: Kysely<Database>): Promise<void> {
  await db.transaction().execute(async (trx) => {
    await sql`
      insert into rooms (id, code, host_player_id, version, variant, adults_only,
        dilemma_language, time_per_dilemma_seconds, new_dilemmas, last_connected_at,
        played_dilemma_ids, compromising_dilemmas)
      values ('TestRoom', 'K7M2Q', 'TestAna', 0, 'nominal', false, 'es', 60, true, now(), '{}',
        false)
    `.execute(trx);
    await sql`
      insert into room_players (id, room_id, position, nickname, identity, avatar_face,
        avatar_hair, avatar_color, played_dilemma_ids, under_eighteen)
      values ('TestAna', 'TestRoom', 0, 'Ana', 'TestAnaIdentity', 'face-07', 'hair-07',
        'turquoise', '{}', false)
    `.execute(trx);
  });
}

/** Luis joining the lobby of Ana with that face. */
async function luisJoinsWith(db: Kysely<Database>, face: string): Promise<void> {
  await sql`
    insert into room_players (id, room_id, position, nickname, identity, avatar_face, avatar_hair,
      avatar_color, played_dilemma_ids, under_eighteen)
    values ('TestLuis', 'TestRoom', 1, 'Luis', 'TestLuisIdentity', ${face}, 'hair-01', 'coral',
      '{}', false)
  `.execute(db);
}

describe(THIS, () => {
  it('should let a player of a room have the faces up to 46, and none after them', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await anaHosts(db);

    // Act & Assert
    await expect(luisJoinsWith(db, 'face-47')).rejects.toThrow('room_players_avatar_face');
    await expect(luisJoinsWith(db, 'face-00')).rejects.toThrow('room_players_avatar_face');
    await luisJoinsWith(db, 'face-46');
  });

  it('should still take the faces from 1 to 30', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await anaHosts(db);

    // Act & Assert
    await luisJoinsWith(db, 'face-30');
  });
});
