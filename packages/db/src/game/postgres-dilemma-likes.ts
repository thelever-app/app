import type { DilemmaLike, DilemmaLikeCounts, DilemmaLikes } from '@thelever-app/game';
import { type Kysely, sql } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/**
 * The likes, one row per identity and dilemma, apart from the rooms so they outlive them. A like
 * given in a game takes the place of one given to the same dilemma from the catalog, with its seal;
 * another one, in a game or from the catalog, leaves it as it was.
 */
export class PostgresDilemmaLikes implements DilemmaLikes {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async like(like: DilemmaLike): Promise<void> {
    const row = rowOf(like, 'game');
    const { identity, dilemmaId } = like;
    await (currentTransaction<GameTables>() ?? this.#db)
      .insertInto('dilemma_likes')
      .values({ identity, dilemma_id: dilemmaId, ...row })
      .onConflict((conflict) =>
        conflict
          .columns(['identity', 'dilemma_id'])
          .doUpdateSet(row)
          .where('dilemma_likes.given_in', '=', 'catalog'),
      )
      .execute();
  }

  async likeFromCatalog(like: DilemmaLike): Promise<void> {
    await (currentTransaction<GameTables>() ?? this.#db)
      .insertInto('dilemma_likes')
      .values({ identity: like.identity, dilemma_id: like.dilemmaId, ...rowOf(like, 'catalog') })
      .onConflict((conflict) => conflict.columns(['identity', 'dilemma_id']).doNothing())
      .execute();
  }

  async unlikeFromCatalog(identity: string, dilemmaId: string): Promise<void> {
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('dilemma_likes')
      .where('identity', '=', identity)
      .where('dilemma_id', '=', dilemmaId)
      .where('given_in', '=', 'catalog')
      .execute();
  }

  async unlike(identity: string, dilemmaId: string): Promise<void> {
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('dilemma_likes')
      .where('identity', '=', identity)
      .where('dilemma_id', '=', dilemmaId)
      .execute();
  }

  async likesOf(
    identity: string,
  ): Promise<readonly (DilemmaLike & { readonly givenIn: 'game' | 'catalog' })[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_likes')
      .selectAll()
      .where('identity', '=', identity)
      .orderBy('liked_at')
      .orderBy('dilemma_id')
      .execute();
    return rows.map((row) => ({
      identity: row.identity,
      dilemmaId: row.dilemma_id,
      givenIn: row.given_in,
      at: row.liked_at,
      seal: {
        gameConsentVersion: row.game_consent_version,
        researchConsentVersion: row.research_consent_version,
        commercialLicenceConsentVersion: row.commercial_licence_consent_version,
        underEighteen: row.under_eighteen,
        objectsToAnalytics: row.objects_to_analytics,
      },
    }));
  }

  async forgetAllOf(identity: string): Promise<void> {
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('dilemma_likes')
      .where('identity', '=', identity)
      .execute();
  }

  async moveAllOf(from: string, into: string): Promise<void> {
    const db = currentTransaction<GameTables>() ?? this.#db;
    await db
      .updateTable('dilemma_likes')
      .set({ identity: into })
      .where('identity', '=', from)
      .where('dilemma_id', 'not in', (eb) =>
        eb
          .selectFrom('dilemma_likes as own')
          .select('own.dilemma_id')
          .where('own.identity', '=', into),
      )
      .execute();
    await db.deleteFrom('dilemma_likes').where('identity', '=', from).execute();
  }

  async countsOf(dilemmaIds: readonly string[]): Promise<readonly DilemmaLikeCounts[]> {
    if (dilemmaIds.length === 0) return [];
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_likes')
      .select([
        'dilemma_id',
        sql<number>`(count(*) filter (where given_in = 'game'))::integer`.as('game'),
        sql<number>`(count(*) filter (where given_in = 'catalog'))::integer`.as('catalog'),
      ])
      .where('dilemma_id', 'in', [...dilemmaIds])
      .groupBy('dilemma_id')
      .orderBy('dilemma_id')
      .execute();
    return rows.map(({ dilemma_id, game, catalog }) => ({ dilemmaId: dilemma_id, game, catalog }));
  }

  async hasLiked(identity: string, dilemmaId: string): Promise<boolean> {
    const found = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_likes')
      .select('identity')
      .where('identity', '=', identity)
      .where('dilemma_id', '=', dilemmaId)
      .executeTakeFirst();
    return found !== undefined;
  }
}

/** What a row keeps of a like besides who gave it and to which dilemma. */
function rowOf({ seal, at }: DilemmaLike, givenIn: 'game' | 'catalog') {
  return {
    given_in: givenIn,
    liked_at: at,
    game_consent_version: seal.gameConsentVersion,
    research_consent_version: seal.researchConsentVersion,
    commercial_licence_consent_version: seal.commercialLicenceConsentVersion,
    under_eighteen: seal.underEighteen,
    objects_to_analytics: seal.objectsToAnalytics,
  };
}
