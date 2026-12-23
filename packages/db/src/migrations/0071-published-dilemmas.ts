import { type Kysely, sql } from 'kysely';

// Dilemmas that players publish in the catalog. What came of publishing one is kept apart from its
// status, since it stays private and in play meanwhile; a version that was public keeps its likes
// when it is published again; and a like remembers the version it was given to, so a new version of
// a dilemma of a player starts with none. Changes discarded or rejected keep their number, so what
// the curation team decides on them never reaches later ones. The curation team can block a creator,
// with the reasons they read. Every new column has a default or takes null, so the server that runs
// until the deploy ends still writes its rows.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`
    alter table dilemmas
      add column publication text
        check (publication in ('in-review', 'rejected', 'not-liked-enough')),
      add constraint dilemmas_publication_private_check
        check (publication is null or visibility = 'private'),
      add column last_number integer check (last_number > 0)
  `.execute(db);
  await sql`
    alter table dilemma_versions add column has_been_public boolean not null default false
  `.execute(db);
  // What the exploration evaluates every night.
  await sql`
    create index dilemma_versions_in_exploration on dilemma_versions (dilemma_id)
      where status = 'in-exploration'
  `.execute(db);

  // Nobody knows which version the likes given until now were for: the current one, as every version
  // of a dilemma of the curated catalog counts, and no dilemma of a player has been public yet.
  await sql`
    alter table dilemma_likes add column version integer not null default 1 check (version > 0)
  `.execute(db);
  await sql`
    update dilemma_likes
    set version = latest.number
    from (
      select dilemma_id, max(number) as number from dilemma_versions group by dilemma_id
    ) as latest
    where latest.dilemma_id = dilemma_likes.dilemma_id and latest.number > 1
  `.execute(db);
  // The version goes last: replacing a view keeps who may read it, and only lets it grow at the end.
  await sql`
    create or replace view dilemma_likes_and_answers as
    select
      coalesce(likes.dilemma_id, plays.dilemma_id) as dilemma_id,
      coalesce(likes.game_likes, 0) as game_likes,
      coalesce(likes.catalog_likes, 0) as catalog_likes,
      coalesce(plays.answers, 0) as answers,
      coalesce(likes.version, plays.version) as version
    from (
      select
        dilemma_id,
        version,
        (count(*) filter (where given_in = 'game'))::integer as game_likes,
        (count(*) filter (where given_in = 'catalog'))::integer as catalog_likes
      from dilemma_likes
      group by dilemma_id, version
    ) as likes
    full join (
      select dilemma_id, version, sum(cardinality(positions))::integer as answers
      from dilemma_plays
      group by dilemma_id, version
    ) as plays on plays.dilemma_id = likes.dilemma_id and plays.version = likes.version
  `.execute(db);

  await sql`
    create table blocked_creators (
      identity text primary key,
      facts jsonb not null,
      rule text not null,
      decided_at timestamptz not null
    )
  `.execute(db);

  await sql`
    alter table filter_flags
      add column purpose text not null default 'private'
        check (purpose in (
          'private', 'private-changes', 'publication', 'public-changes', 'translation'
        ))
  `.execute(db);
  await sql`alter table moderation_issues add column blocked_creator text`.execute(db);
  await sql`
    create index moderation_issues_blocking_a_creator on moderation_issues (blocked_creator)
      where blocked_creator is not null
  `.execute(db);
}
