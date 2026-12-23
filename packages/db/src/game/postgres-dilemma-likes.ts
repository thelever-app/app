import type {
  CountedDilemma,
  DilemmaLike,
  DilemmaLikeCounts,
  DilemmaLikes,
} from '@thelever-app/game';
import { type Kysely, sql } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';
import { counted } from './postgres-dilemma-plays.ts';

/**
 * The likes, one row per identity and dilemma, apart from the rooms so they outlive them. A like of
 * a later version takes the place of the one before, with its seal, and so does one given in a game
 * to the same version as one given from the catalog; any other leaves it as it was.
 */
export class PostgresDilemmaLikes implements DilemmaLikes {
  readonly #db: Kysely<GameTables>;
  readonly #isCurated: (dilemmaId: string) => boolean;

  /** `isCurated`: whether a dilemma is of the curated catalog, which only `hasLiked` asks; none unless told. */
  constructor(db: Kysely<GameTables>, isCurated: (dilemmaId: string) => boolean = () => false) {
    this.#db = db;
    this.#isCurated = isCurated;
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
          .where((eb) =>
            eb.or([
              eb('dilemma_likes.version', '<', like.version),
              eb.and([
                eb('dilemma_likes.version', '=', like.version),
                eb('dilemma_likes.given_in', '=', 'catalog'),
              ]),
            ]),
          ),
      )
      .execute();
  }

  async likeFromCatalog(like: DilemmaLike): Promise<void> {
    const row = rowOf(like, 'catalog');
    await (currentTransaction<GameTables>() ?? this.#db)
      .insertInto('dilemma_likes')
      .values({ identity: like.identity, dilemma_id: like.dilemmaId, ...row })
      .onConflict((conflict) =>
        conflict
          .columns(['identity', 'dilemma_id'])
          .doUpdateSet(row)
          .where('dilemma_likes.version', '<', like.version),
      )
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
      version: row.version,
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
    // Of a dilemma both liked, the like of the later version stays.
    await db
      .deleteFrom('dilemma_likes as own')
      .where('own.identity', '=', into)
      .where(({ exists, selectFrom }) =>
        exists(
          selectFrom('dilemma_likes as moved')
            .select('moved.dilemma_id')
            .where('moved.identity', '=', from)
            .whereRef('moved.dilemma_id', '=', 'own.dilemma_id')
            .whereRef('moved.version', '>', 'own.version'),
        ),
      )
      .execute();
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

  async countsOf(dilemmas: readonly CountedDilemma[]): Promise<readonly DilemmaLikeCounts[]> {
    if (dilemmas.length === 0) return [];
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_likes')
      .select([
        'dilemma_id',
        sql<number>`(count(*) filter (where given_in = 'game'))::integer`.as('game'),
        sql<number>`(count(*) filter (where given_in = 'catalog'))::integer`.as('catalog'),
      ])
      .where(counted(dilemmas))
      .groupBy('dilemma_id')
      .orderBy('dilemma_id')
      .execute();
    return rows.map(({ dilemma_id, game, catalog }) => ({ dilemmaId: dilemma_id, game, catalog }));
  }

  async hasLiked(identity: string, dilemmaId: string, version: number): Promise<boolean> {
    const like = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_likes')
      .select('version')
      .where('identity', '=', identity)
      .where('dilemma_id', '=', dilemmaId)
      .executeTakeFirst();
    return like !== undefined && (like.version >= version || this.#isCurated(dilemmaId));
  }
}

/** What a row keeps of a like besides who gave it and to which dilemma. */
function rowOf({ version, seal, at }: DilemmaLike, givenIn: 'game' | 'catalog') {
  return {
    version,
    given_in: givenIn,
    liked_at: at,
    game_consent_version: seal.gameConsentVersion,
    research_consent_version: seal.researchConsentVersion,
    commercial_licence_consent_version: seal.commercialLicenceConsentVersion,
    under_eighteen: seal.underEighteen,
    objects_to_analytics: seal.objectsToAnalytics,
  };
}
