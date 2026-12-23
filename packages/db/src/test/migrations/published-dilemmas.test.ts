import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0070-vote-alone-and-catalog-facts';
const THIS = '0071-published-dilemmas';
const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** An empty database of its own, migrated up to the one before. */
async function databaseBefore(): Promise<Kysely<Database>> {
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
  await migrateTo(db, BEFORE);
  return db;
}

/** A dilemma of the catalog with that many versions, liked by Ana before the migration. */
async function likedWithVersions(db: Kysely<Database>, id: string, versions: number) {
  await sql`
    insert into dilemmas (id, public_id, language, creator_type, visibility)
    values (${id}, ${`Public-${id}`}, 'es', 'curation-team', 'public')
  `.execute(db);
  for (let number = 1; number <= versions; number += 1) {
    await sql`
      insert into dilemma_versions
        (dilemma_id, number, text, category, minimum_age, type, compromising, scale, fixed_order,
         has_gap, status)
      values
        (${id}, ${number}, 'TestText', 'honesty', 16, 'standard', false, 'everyday', false, false,
         'in-catalog')
    `.execute(db);
  }
  await likeBefore(db, id, 'TestAna');
}

/** What the server that runs until the deploy ends writes: it knows no version. */
async function likeBefore(db: Kysely<Database>, id: string, identity: string) {
  await sql`
    insert into dilemma_likes
      (identity, dilemma_id, given_in, liked_at, game_consent_version, under_eighteen,
       objects_to_analytics)
    values (${identity}, ${id}, 'game', now(), 'TestVersion', false, false)
  `.execute(db);
}

describe('0071-published-dilemmas', () => {
  it('should give the likes the current version of their dilemma, and add them up by version', async () => {
    // Arrange
    const db = await databaseBefore();
    await likedWithVersions(db, 'dlm-1', 1);
    await likedWithVersions(db, 'dlm-2', 3);

    // Act
    await migrateTo(db, THIS);

    // Assert
    const likes = await db
      .selectFrom('dilemma_likes_and_answers')
      .select(['dilemma_id', 'version', 'game_likes', 'answers'])
      .orderBy('dilemma_id')
      .execute();
    expect(likes).toEqual([
      { dilemma_id: 'dlm-1', version: 1, game_likes: 1, answers: 0 },
      { dilemma_id: 'dlm-2', version: 3, game_likes: 1, answers: 0 },
    ]);
  });

  it('should still take the likes of a server that knows no version', async () => {
    // Arrange
    const db = await databaseBefore();
    await likedWithVersions(db, 'dlm-1', 1);
    await migrateTo(db, THIS);

    // Act
    await likeBefore(db, 'dlm-1', 'TestLuis');

    // Assert
    const likes = await db.selectFrom('dilemma_likes').select('version').execute();
    expect(likes).toEqual([{ version: 1 }, { version: 1 }]);
  });

  it('should only keep what came of publishing a dilemma while it is private', async () => {
    // Arrange
    const db = await databaseBefore();
    await likedWithVersions(db, 'dlm-1', 1);
    await migrateTo(db, THIS);

    // Act & Assert
    await expect(
      sql`update dilemmas set publication = 'in-review' where id = 'dlm-1'`.execute(db),
    ).rejects.toThrow('dilemmas_publication_private_check');
  });
});
