import { describeCatalogQueriesContract } from '@thelever-app/dilemmas/contracts';
import { Dilemma, type LikesAndAnswers } from '@thelever-app/dilemmas';
import { type Kysely, sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresCatalogQueries } from '../postgres-catalog-queries.ts';
import { PostgresDilemmaRepository } from '../postgres-dilemma-repository.ts';

const database = useTestDatabase<Database>();

/** Keeps those likes and answers as Game does: a row for each like, and a play with every answer. */
async function play(
  db: Kysely<Database>,
  { dilemmaId, gameLikes, catalogLikes, answers }: LikesAndAnswers,
): Promise<void> {
  const likes = [
    ...Array.from({ length: gameLikes }, () => 'game' as const),
    ...Array.from({ length: catalogLikes }, () => 'catalog' as const),
  ];
  if (likes.length > 0) {
    await db
      .insertInto('dilemma_likes')
      .values(
        likes.map((givenIn, index) => ({
          identity: `TestIdentity${index}`,
          dilemma_id: dilemmaId,
          given_in: givenIn,
          liked_at: new Date(),
          game_consent_version: 'TestVersion',
          research_consent_version: null,
          commercial_licence_consent_version: null,
          under_eighteen: false,
          objects_to_analytics: false,
        })),
      )
      .execute();
  }
  if (answers > 0) {
    await db
      .insertInto('dilemma_plays')
      .values({
        game_id: `TestGameOf${dilemmaId}`,
        dilemma_id: dilemmaId,
        version: 1,
        positions: Array.from({ length: answers }, () => 1),
        reactions: [],
      })
      .execute();
  }
}

describeCatalogQueriesContract('PostgresCatalogQueries', async () => {
  const db = database.db();
  await emptyTables(db);
  return {
    repository: new PostgresDilemmaRepository(db),
    queries: new PostgresCatalogQueries(db),
    play: (counts) => play(db, counts),
  };
});

describe('PostgresCatalogQueries', () => {
  it('should put by id in the newest those created in the same millisecond', async () => {
    // Arrange
    const db = database.db();
    await emptyTables(db);
    const repository = new PostgresDilemmaRepository(db);
    const microseconds = { 'dlm-1': '100', 'dlm-2': '900', 'dlm-3': '500' };
    for (const [id, micros] of Object.entries(microseconds)) {
      await repository.save(inExploration(id));
      await sql`update dilemmas set created_at = ${`2026-12-23 10:00:00.123${micros}+00`}::timestamptz
        where id = ${id}`.execute(db);
    }
    const queries = new PostgresCatalogQueries(db);
    const criteria = {
      status: 'in-exploration',
      language: 'es',
      maximumMinimumAge: 18,
      order: 'newest',
    } as const;

    // Act
    const first = await queries.explore(criteria, { size: 2 });
    const second = await queries.explore(criteria, { size: 2, after: first.next! });

    // Assert
    expect(first.summaries.map(({ id }) => id)).toEqual(['dlm-1', 'dlm-2']);
    expect(second.summaries.map(({ id }) => id)).toEqual(['dlm-3']);
  });
});

function inExploration(id: string): Dilemma {
  return Dilemma.restore({
    id,
    publicId: `${id}PublicId`,
    language: 'es',
    creator: { type: 'curation-team' },
    visibility: 'public',
    version: {
      number: 1,
      text: `TextOf${id}`,
      options: [
        { id: `${id}Option1`, text: 'TestOption1' },
        { id: `${id}Option2`, text: 'TestOption2' },
      ],
      category: 'honesty',
      tags: ['testtag'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
      status: 'in-exploration',
    },
  });
}
