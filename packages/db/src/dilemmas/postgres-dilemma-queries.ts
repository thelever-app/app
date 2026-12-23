import {
  type CandidateCriteria,
  type DilemmaCandidate,
  type DilemmaCriteria,
  type DilemmaPage,
  type DilemmaQueries,
  InvalidPageError,
  type PageRequest,
} from '@thelever-app/dilemmas';
import { type Kysely, type RawBuilder, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';
import {
  compromisingNow,
  hasTag,
  matching,
  matchesTyped,
  readingTyped,
  summariesOf,
  summaryOf,
  type SummaryRow,
} from './matching-dilemmas.ts';

/**
 * Where a page ends, so the next one starts right after it in the same order: by id without a
 * text; with one, by the rank of the last dilemma and then by its id.
 */
type PageEnd =
  | { readonly id: string }
  | { readonly id: string; readonly wholeTag: boolean; readonly similarity: number };

/**
 * The reads of lists of dilemmas on PostgreSQL: one query each, which gives only what a list shows
 * and pages by where the page before ended, not by an offset, so a page costs the same however far
 * it is. The text is looked for with pg_trgm, which the trigram indexes of the text and the tags back.
 */
export class PostgresDilemmaQueries implements DilemmaQueries {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async candidatesOf(criteria: CandidateCriteria): Promise<DilemmaCandidate[]> {
    if (criteria.categories?.length === 0 || criteria.count === 0) return [];
    const playedIds = criteria.playedBy.map(({ dilemmaId }) => dilemmaId);
    const players = criteria.playedBy.map(({ players: count }) => count);
    const played = sql<{ id: string; players: number }>`(
      select * from unnest(${playedIds}::text[], ${players}::integer[]) as played (id, players)
    )`.as('played');
    const rows = await matching(this.#connection(), criteria)
      .leftJoin(played, (join) => join.onRef('played.id', '=', 'dilemmas.id'))
      .$if(!criteria.includeGap, (query) => query.where('dilemma_versions.has_gap', '=', false))
      .$if(criteria.content.age !== 'any', (query) =>
        query.where(
          'dilemma_versions.minimum_age',
          '=',
          criteria.content.age === 'adults-only' ? 18 : 16,
        ),
      )
      .$if(criteria.content.compromising === 'yes', (query) => query.where(compromisingNow()))
      .$if(criteria.content.compromising === 'no', (query) =>
        query.where(sql<boolean>`not ${compromisingNow()}`),
      )
      .$if(criteria.excludedIds.length > 0, (query) =>
        query.where(sql<boolean>`dilemmas.id <> all(${[...criteria.excludedIds]}::text[])`),
      )
      .select([
        'dilemmas.id',
        'dilemma_versions.type',
        'dilemma_versions.scale',
        'dilemma_versions.minimum_age',
        'dilemma_versions.has_gap',
      ])
      // Those played by fewer players first, and at random within each: only `count` leave the
      // database.
      .orderBy(sql`coalesce(played.players, 0)`)
      .orderBy(sql`random()`)
      .limit(criteria.count)
      .execute();
    return rows.map(({ id, type, scale, minimum_age, has_gap }) => ({
      id,
      type,
      scale,
      minimumAge: minimum_age,
      hasGap: has_gap,
    }));
  }

  async search(criteria: DilemmaCriteria, { after, size }: PageRequest): Promise<DilemmaPage> {
    const end = after === undefined ? undefined : pageEndOf(after);
    const typed = criteria.text?.trim() ?? '';
    if (end && 'wholeTag' in end !== (typed !== '')) throw new InvalidPageError(after!);
    if (criteria.dilemmaIds?.length === 0 || criteria.categories?.length === 0) {
      return { summaries: [] };
    }

    // One more than the page, to know whether there is a next one.
    const rows =
      typed === ''
        ? await this.#byId(criteria, end, size + 1)
        : await readingTyped(this.#db, (db) => this.#byRank(db, criteria, typed, end, size + 1));
    const page = rows.slice(0, size);
    const last = rows.length > size ? page.at(-1) : undefined;
    return {
      summaries: page.map(summaryOf),
      ...(last && { next: nextAfter(last) }),
    };
  }

  #byId(criteria: DilemmaCriteria, end: PageEnd | undefined, limit: number) {
    return summariesOf(this.#connection(), criteria)
      .$if(end !== undefined, (query) =>
        query.where(sql<boolean>`dilemmas.id collate "C" > ${end!.id}`),
      )
      .orderBy(sql`dilemmas.id collate "C"`)
      .limit(limit)
      .execute();
  }

  #byRank(
    db: Kysely<DilemmasTables>,
    criteria: DilemmaCriteria,
    typed: string,
    end: PageEnd | undefined,
    limit: number,
  ) {
    const ranked = summariesOf(db, criteria)
      .where(matchesTyped(typed))
      .select([
        sql<boolean>`${hasTag(sql`= search_text(${typed})`)}`.as('whole_tag'),
        sql<number>`${similarityTo(typed)}::float8`.as('similarity'),
      ]);
    return db
      .selectFrom(ranked.as('ranked'))
      .selectAll()
      .$if(end !== undefined && 'wholeTag' in end, (query) => {
        const { id, wholeTag, similarity } = end as Extract<PageEnd, { wholeTag: boolean }>;
        // After it in the order of the search: a whole tag first, then the most alike, then by id.
        return query.where(sql<boolean>`(
          (not whole_tag and ${wholeTag})
          or (whole_tag = ${wholeTag} and (
            similarity < ${similarity}::float8
            or (similarity = ${similarity}::float8 and id collate "C" > ${id})
          ))
        )`);
      })
      .orderBy('whole_tag', 'desc')
      .orderBy('similarity', 'desc')
      .orderBy(sql`id collate "C"`)
      .limit(limit)
      .execute();
  }

  #connection(): Kysely<DilemmasTables> {
    return currentTransaction<DilemmasTables>() ?? this.#db;
  }
}

/** A row of a search: with a text, with its rank too. */
type FoundRow = SummaryRow & { readonly whole_tag?: boolean; readonly similarity?: number };

/** Where the next page starts, after that row: opaque to whoever pages. */
function nextAfter(row: FoundRow): string {
  const end: PageEnd =
    row.whole_tag === undefined || row.similarity === undefined
      ? { id: row.id }
      : { id: row.id, wholeTag: row.whole_tag, similarity: row.similarity };
  return Buffer.from(JSON.stringify(end)).toString('base64url');
}

/** Where the page before ended, or InvalidPageError if `after` is not where a page ends. */
function pageEndOf(after: string): PageEnd {
  try {
    const end: unknown = JSON.parse(Buffer.from(after, 'base64url').toString());
    if (typeof end === 'object' && end !== null && 'id' in end && typeof end.id === 'string') {
      if (!('wholeTag' in end) && !('similarity' in end)) return { id: end.id };
      if (
        'wholeTag' in end &&
        typeof end.wholeTag === 'boolean' &&
        'similarity' in end &&
        typeof end.similarity === 'number'
      ) {
        return { id: end.id, wholeTag: end.wholeTag, similarity: end.similarity };
      }
    }
  } catch {
    // Not a page of a search.
  }
  throw new InvalidPageError(after);
}

/** How alike what was typed is to the text or to the most alike tag, from 0 to 1. */
function similarityTo(typed: string): RawBuilder<number> {
  return sql<number>`greatest(
    word_similarity(search_text(${typed}), search_text(dilemma_versions.text)),
    coalesce((
      select max(word_similarity(search_text(${typed}), search_text(typed_tags.tag)))
      from dilemma_version_tags as typed_tags
      where typed_tags.dilemma_id = dilemma_versions.dilemma_id
        and typed_tags.version = dilemma_versions.number
    ), 0)
  )`;
}
