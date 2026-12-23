import {
  CATALOG_ID_PATTERN,
  CATALOG_LIKE_WEIGHT,
  type CatalogCriteria,
  type CatalogPage,
  type CatalogPlace,
  type CatalogQueries,
  CONFIDENCE_QUANTILE,
  type DilemmaSummary,
  GAME_LIKE_WEIGHT,
  nextAfterPlace,
  type PageRequest,
  placeOf,
} from '@thelever-app/dilemmas';
import { type Kysely, type RawBuilder, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';
import {
  hasContent,
  matching,
  matchesTyped,
  notPlayed,
  readingTyped,
  summariesOf,
  summaryOf,
} from './matching-dilemmas.ts';

/** A dilemma of the page and its place, and how many match: one row without a dilemma if the page is empty. */
interface PlacedRow {
  readonly total: number;
  readonly categories: number;
  readonly id: string | null;
  readonly first: number;
  readonly number: number;
}

/**
 * The catalog on PostgreSQL, which rates it, puts it in order and cuts the page: the room server
 * only gets the dilemmas of the page, however many the catalog has.
 */
export class PostgresCatalogQueries implements CatalogQueries {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async explore(criteria: CatalogCriteria, { after, size }: PageRequest): Promise<CatalogPage> {
    const end = after === undefined ? undefined : placeOf(after);
    if (criteria.categories?.length === 0) return { summaries: [], total: 0, categories: 0 };
    const typed = criteria.text?.trim() ?? '';
    // One more than the page, to know whether there is a next one.
    const read = (db: Kysely<DilemmasTables>) => placed(db, criteria, typed, end, size + 1);
    const rows = typed === '' ? await read(this.#connection()) : await readingTyped(this.#db, read);
    const places = rows.flatMap(({ id, first, number }): CatalogPlace[] =>
      id === null ? [] : [[first, number, id]],
    );
    const page = places.slice(0, size);
    const last = places.length > size ? page.at(-1) : undefined;
    const summaries = await this.#summariesOf(
      page.map(([, , id]) => id),
      criteria,
    );
    return {
      // One that left the catalog between the two reads is not in the page.
      summaries: page.flatMap(([, , id]) => summaries.get(id) ?? []),
      total: rows[0]?.total ?? 0,
      categories: rows[0]?.categories ?? 0,
      ...(last && { next: nextAfterPlace(last) }),
    };
  }

  /** What the rows of the page show, by the id of each dilemma. */
  async #summariesOf(
    dilemmaIds: readonly string[],
    { status, language, maximumMinimumAge }: CatalogCriteria,
  ): Promise<ReadonlyMap<string, DilemmaSummary>> {
    if (dilemmaIds.length === 0) return new Map();
    const rows = await summariesOf(this.#connection(), {
      status,
      language,
      maximumMinimumAge,
      includeCompromising: true,
      dilemmaIds,
    }).execute();
    return new Map(rows.map((row) => [row.id, summaryOf(row)]));
  }

  #connection(): Kysely<DilemmasTables> {
    return currentTransaction<DilemmasTables>() ?? this.#db;
  }
}

/** The places of the page after `end`, at most `limit`, and how many dilemmas match in every page. */
async function placed(
  db: Kysely<DilemmasTables>,
  criteria: CatalogCriteria,
  typed: string,
  end: CatalogPlace | undefined,
  limit: number,
): Promise<readonly PlacedRow[]> {
  const {
    status,
    language,
    maximumMinimumAge,
    categories,
    content,
    playedIds = [],
    order,
  } = criteria;
  const found = matching(db, {
    status,
    language,
    maximumMinimumAge,
    includeCompromising: true,
    ...(categories && { categories }),
  })
    .$if(content !== undefined, (query) => query.where(hasContent(content!)))
    .$if(playedIds.length > 0, (query) => query.where(notPlayed(playedIds)))
    .$if(typed !== '', (query) => query.where(matchesTyped(typed)))
    .select([
      'dilemmas.id',
      'dilemmas.created_at',
      'dilemma_versions.category',
      sql<string>`coalesce(dilemmas.translation_of, dilemmas.id)`.as('original_id'),
    ]);
  const places =
    order === 'best'
      ? sql`
          select found.id, found.category, -coalesce(rated.rating, 0) as first,
            coalesce(
              substring(found.id from ${CATALOG_ID_PATTERN})::float8,
              ${Number.MAX_SAFE_INTEGER}::float8
            ) as number
          from found left join (${ratings(db, { status, maximumMinimumAge })}) as rated
            on rated.original_id = found.original_id`
      : // To the millisecond, as the summaries tell when each dilemma was created.
        sql`
          select id, category, -floor(extract(epoch from created_at) * 1000)::float8 as first,
            0::float8 as number
          from found`;
  const afterEnd = end
    ? sql`where (first, number, id collate "C") > (${end[0]}::float8, ${end[1]}::float8, ${end[2]})`
    : sql``;
  const { rows } = await sql<PlacedRow>`
    with found as (${found}),
    places as materialized (${places}),
    page as (
      select id, first, number from places ${afterEnd}
      order by first, number, id collate "C"
      limit ${limit}
    )
    select counted.total, counted.categories, page.id, page.first, page.number
    from (
      select count(*)::integer as total, count(distinct category)::integer as categories from places
    ) as counted
    left join page on true
    order by page.first, page.number, page.id collate "C"
  `.execute(db);
  return rows;
}

/**
 * The rating of each original somebody liked or played, as Rating.of works it out: it counts the
 * dilemma and its translations in every language, at every version if it is of the curated catalog
 * and only at the current one if it is of a player, as countedOf says.
 */
function ratings(
  db: Kysely<DilemmasTables>,
  criteria: Pick<CatalogCriteria, 'status' | 'maximumMinimumAge'>,
): RawBuilder<unknown> {
  const counted = matching(db, { ...criteria, includeCompromising: true })
    .innerJoin('dilemma_likes_and_answers as counts', (join) =>
      join
        .onRef('counts.dilemma_id', '=', 'dilemmas.id')
        .on(
          sql<boolean>`(counts.version = dilemma_versions.number or dilemmas.id ~ ${CATALOG_ID_PATTERN})`,
        ),
    )
    .select([
      sql<string>`coalesce(dilemmas.translation_of, dilemmas.id)`.as('original_id'),
      sql<number>`sum(
        counts.game_likes * ${GAME_LIKE_WEIGHT}::float8
        + counts.catalog_likes * ${CATALOG_LIKE_WEIGHT}::float8
      )`.as('weighted'),
      sql<number>`sum(counts.answers)::float8`.as('players'),
    ])
    .groupBy(sql`1`);
  const z = sql`${CONFIDENCE_QUANTILE}::float8`;
  return sql`
    select original_id,
      (
        share + ${z} * ${z} / (2 * players)
        - ${z} * sqrt(share * (1 - share) / players + ${z} * ${z} / (4 * players * players))
      ) / (1 + ${z} * ${z} / players) as rating
    from (
      select original_id, players, least(weighted / players, 1) as share
      from (${counted}) as counted
      where players > 0 and weighted > 0
    ) as shared`;
}
