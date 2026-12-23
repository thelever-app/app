import { describeCatalogQueriesContract } from '@thelever-app/dilemmas/contracts';
import {
  type Creator,
  Dilemma,
  type DilemmaStatus,
  type LikesAndAnswers,
} from '@thelever-app/dilemmas';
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
  version = 1,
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
          identity: `TestIdentity${version}-${index}`,
          dilemma_id: dilemmaId,
          version,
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
        game_id: `TestGameOf${dilemmaId}-${version}`,
        dilemma_id: dilemmaId,
        version,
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
      await repository.save(inTheCatalog(id));
      await sql`update dilemmas set created_at = ${`2026-12-23 10:00:00.123${micros}+00`}::timestamptz
        where id = ${id}`.execute(db);
    }
    const queries = new PostgresCatalogQueries(db);
    const criteria = {
      status: 'in-catalog',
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

  it('should rate a dilemma of a player by its current version, and one of the catalog by all', async () => {
    // Arrange: both had their likes at the first version, and both have a second one.
    const db = database.db();
    await emptyTables(db);
    const repository = new PostgresDilemmaRepository(db);
    const player = { type: 'player', identity: 'TestAna' } as const;
    const team = { type: 'curation-team' } as const;
    for (const number of [1, 2]) {
      await repository.save(publicDilemma('TestOfAna', player, 'in-catalog', number));
      await repository.save(publicDilemma('dlm-1', team, 'in-catalog', number));
    }
    await repository.save(publicDilemma('dlm-2', team, 'in-catalog'));
    await play(db, { dilemmaId: 'TestOfAna', gameLikes: 40, catalogLikes: 0, answers: 40 });
    await play(db, { dilemmaId: 'dlm-1', gameLikes: 30, catalogLikes: 0, answers: 40 });
    await play(db, { dilemmaId: 'dlm-2', gameLikes: 10, catalogLikes: 0, answers: 40 });
    await play(db, { dilemmaId: 'TestOfAna', gameLikes: 5, catalogLikes: 0, answers: 40 }, 2);

    // Act
    const { summaries } = await new PostgresCatalogQueries(db).explore(
      { status: 'in-catalog', language: 'es', maximumMinimumAge: 18, order: 'best' },
      { size: 10 },
    );

    // Assert
    expect(summaries.map(({ id }) => id)).toEqual(['dlm-1', 'dlm-2', 'TestOfAna']);
  });
});

function inTheCatalog(id: string): Dilemma {
  return publicDilemma(id, { type: 'curation-team' }, 'in-catalog');
}

function publicDilemma(
  id: string,
  creator: Creator,
  status: DilemmaStatus,
  number: number = 1,
): Dilemma {
  return Dilemma.restore({
    id,
    publicId: `${id}PublicId`,
    language: 'es',
    creator,
    visibility: 'public',
    version: {
      number,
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
      status,
    },
  });
}
