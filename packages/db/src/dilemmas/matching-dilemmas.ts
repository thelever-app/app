import {
  type Category,
  type DilemmaContent,
  type DilemmaCriteria,
  type DilemmaSummary,
  type DilemmaType,
  type Scale,
  WORD_SIMILARITY,
} from '@thelever-app/dilemmas';
import { type Kysely, type RawBuilder, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** What a list shows of the dilemmas that match, at their current version. */
export function summariesOf(db: Kysely<DilemmasTables>, criteria: DilemmaCriteria) {
  return matching(db, criteria)
    .$if(criteria.dilemmaIds !== undefined, (query) =>
      query.where('dilemmas.id', 'in', criteria.dilemmaIds ?? []),
    )
    .select([
      'dilemmas.id',
      'dilemmas.public_id',
      sql<string>`coalesce(dilemmas.translation_of, dilemmas.id)`.as('original_id'),
      'dilemmas.created_at',
      'dilemma_versions.number as version',
      'dilemma_versions.text',
      'dilemma_versions.minimum_age',
      'dilemma_versions.category',
      'dilemma_versions.type',
      'dilemma_versions.scale',
      compromisingNow().as('compromising'),
      'dilemma_versions.has_gap',
      sql<string[]>`array(
        select tag from dilemma_version_tags as tags
        where tags.dilemma_id = dilemma_versions.dilemma_id
          and tags.version = dilemma_versions.number
        order by tags.position
      )`.as('tags'),
      sql<number>`(
        select count(*)::integer from dilemma_version_options as options
        where options.dilemma_id = dilemma_versions.dilemma_id
          and options.version = dilemma_versions.number
      )`.as('option_count'),
    ]);
}

/**
 * The current version of each public dilemma, or private one of the creator given, that matches
 * what a game and a search share. A translation carries the creator of its original.
 */
export function matching(
  db: Kysely<DilemmasTables>,
  criteria: Omit<DilemmaCriteria, 'text' | 'dilemmaIds'>,
) {
  const { creator } = criteria;
  return (
    db
      .selectFrom('dilemmas')
      .innerJoin('dilemma_versions', 'dilemma_versions.dilemma_id', 'dilemmas.id')
      .$if(creator === undefined, (query) => query.where('dilemmas.visibility', '=', 'public'))
      .$if(creator !== undefined, (query) =>
        query
          .where('dilemmas.visibility', '=', 'private')
          .where('dilemmas.creator_type', '=', 'player')
          .where('dilemmas.creator_identity', '=', creator ?? ''),
      )
      // Only the current version of each dilemma: no later one exists.
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('dilemma_versions as later')
              .select('later.number')
              .whereRef('later.dilemma_id', '=', 'dilemma_versions.dilemma_id')
              .whereRef('later.number', '>', 'dilemma_versions.number'),
          ),
        ),
      )
      .where('dilemma_versions.status', '=', criteria.status)
      .where('dilemma_versions.minimum_age', '<=', criteria.maximumMinimumAge)
      .$if(!criteria.includeCompromising, (query) =>
        query.where(sql<boolean>`not ${compromisingNow()}`),
      )
      .$if(criteria.language !== undefined, (query) =>
        query.where('dilemmas.language', '=', criteria.language ?? ''),
      )
      .$if(criteria.categories !== undefined, (query) =>
        query.where('dilemma_versions.category', 'in', criteria.categories ?? []),
      )
  );
}

/** A row of summariesOf. */
export interface SummaryRow {
  readonly id: string;
  readonly public_id: string;
  readonly original_id: string;
  readonly created_at: Date;
  readonly version: number;
  readonly text: string;
  readonly minimum_age: number;
  readonly category: Category;
  readonly tags: string[];
  readonly option_count: number;
  readonly compromising: boolean;
  readonly type: DilemmaType;
  readonly scale: Scale;
  readonly has_gap: boolean;
}

export function summaryOf(row: SummaryRow): DilemmaSummary {
  return {
    id: row.id,
    publicId: row.public_id,
    originalId: row.original_id,
    createdAt: row.created_at,
    version: row.version,
    text: row.text,
    minimumAge: row.minimum_age as DilemmaSummary['minimumAge'],
    category: row.category,
    tags: row.tags,
    optionCount: row.option_count,
    compromising: row.compromising,
    type: row.type,
    scale: row.scale,
    hasGap: row.has_gap,
  };
}

/**
 * Whether the version of the dilemma is compromising, or it is a translation whose original is
 * compromising at its current version: one the translator has not caught up with yet.
 */
export function compromisingNow(): RawBuilder<boolean> {
  return sql<boolean>`(dilemma_versions.compromising or exists (
    select 1 from dilemma_versions as original_now
    where original_now.dilemma_id = dilemmas.translation_of
      and original_now.compromising
      and not exists (
        select 1 from dilemma_versions as later_original
        where later_original.dilemma_id = original_now.dilemma_id
          and later_original.number > original_now.number
      )
  ))`;
}

/** Whether the version of the dilemma is of the content asked. */
export function hasContent({ age, compromising }: DilemmaContent): RawBuilder<boolean> {
  const conditions = [
    ...(age === 'any'
      ? []
      : [sql`dilemma_versions.minimum_age = ${age === 'adults-only' ? 18 : 16}`]),
    ...(compromising === 'any'
      ? []
      : [compromising === 'yes' ? compromisingNow() : sql`not ${compromisingNow()}`]),
  ];
  return conditions.length === 0
    ? sql<boolean>`true`
    : sql<boolean>`(${sql.join(conditions, sql` and `)})`;
}

/** Whether the dilemma is none of those played, nor another language of one, whatever its status. */
export function notPlayed(playedIds: readonly string[]): RawBuilder<boolean> {
  return sql<boolean>`coalesce(dilemmas.translation_of, dilemmas.id) not in (
    select coalesce(played.translation_of, played.id) from dilemmas as played
    where played.id = any(${[...playedIds]}::text[])
  )`;
}

/** Whether a tag of the version of the dilemma, as search_text leaves it, holds the condition. */
export function hasTag(condition: RawBuilder<unknown>): RawBuilder<boolean> {
  return sql<boolean>`exists (
    select 1 from dilemma_version_tags as typed_tags
    where typed_tags.dilemma_id = dilemma_versions.dilemma_id
      and typed_tags.version = dilemma_versions.number
      and search_text(typed_tags.tag) ${condition}
  )`;
}

/**
 * A word typed is part of the text or of a tag, or alike enough to one, as pg_trgm measures it:
 * `ilike` and `<%` are what the trigram indexes answer.
 */
function matchesWord(word: string): RawBuilder<boolean> {
  const pattern = sql`'%' || replace(replace(replace(search_text(${word}), '\\', '\\\\'), '%', '\\%'), '_', '\\_') || '%'`;
  const alike = (field: RawBuilder<unknown>) =>
    sql`(${field} ilike ${pattern} or search_text(${word}) <% ${field})`;
  return sql<boolean>`(${alike(sql`search_text(dilemma_versions.text)`)} or exists (
    select 1 from dilemma_version_tags as typed_tags
    where typed_tags.dilemma_id = dilemma_versions.dilemma_id
      and typed_tags.version = dilemma_versions.number
      and ${alike(sql`search_text(typed_tags.tag)`)}
  ))`;
}

/** Every word typed is part of the text or of a tag of the version, or alike enough to one. */
export function matchesTyped(typed: string): RawBuilder<boolean> {
  const words = typed.split(/\s+/).filter((word) => word.length > 0);
  return sql<boolean>`${sql.join(words.map(matchesWord), sql` and `)}`;
}

/**
 * Runs a read that uses matchesTyped, whose `<%` matches with the threshold of its transaction: one
 * wrong letter. In the transaction of the command, or in one of its own.
 */
export async function readingTyped<T>(
  db: Kysely<DilemmasTables>,
  read: (db: Kysely<DilemmasTables>) => Promise<T>,
): Promise<T> {
  const work = async (transaction: Kysely<DilemmasTables>) => {
    await sql`select set_config('pg_trgm.word_similarity_threshold', ${String(WORD_SIMILARITY)}, true)`.execute(
      transaction,
    );
    return read(transaction);
  };
  const transaction = currentTransaction<DilemmasTables>();
  return transaction ? work(transaction) : db.transaction().execute(work);
}
