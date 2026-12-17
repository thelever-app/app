import { type Kysely, sql } from 'kysely';

// Private dilemmas that players write. The changes in review of one wait in a table of their own,
// as the version they would be, so the versions stay those games play and the latest one is still
// the current one. A version the curation team rejected keeps why, for its creator. The issue of a
// version the automatic filter found doubtful points to it without a foreign key, since its creator
// may delete the dilemma while the issue is kept 3 years, and keeps what the filter found. What a
// game played of each private dilemma it revealed is kept apart, without who, and outlives the room
// for the statistics of its creator. A direct migration, with no expand and contract, until real
// players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`
    create table dilemma_pending_versions (
      dilemma_id text primary key references dilemmas (id) on delete cascade,
      version jsonb not null
    )
  `.execute(db);
  await sql`
    create table dilemma_version_rejections (
      dilemma_id text not null,
      version integer not null,
      facts jsonb not null,
      rule text not null,
      decided_at timestamptz not null,
      primary key (dilemma_id, version),
      foreign key (dilemma_id, version) references dilemma_versions (dilemma_id, number)
        on delete cascade
    )
  `.execute(db);
  // The dilemmas a player created, the newest first.
  await sql`
    create index dilemmas_by_creator on dilemmas (creator_identity, created_at)
      where creator_identity is not null
  `.execute(db);

  await sql`
    alter table moderation_issues
      drop constraint moderation_issues_content_kind_check,
      add column reviewed_dilemma_id text,
      add column reviewed_version integer,
      add constraint moderation_issues_content_kind_check
        check (content_kind in ('dilemma', 'nickname', 'reference', 'dilemma-review')),
      add constraint moderation_issues_dilemma_review_check
        check (
          (content_kind = 'dilemma-review') = (reviewed_dilemma_id is not null)
          and (content_kind = 'dilemma-review') = (reviewed_version is not null)
        )
  `.execute(db);
  // One undecided issue per version: the filter flags it once.
  await sql`
    create unique index moderation_issues_undecided_dilemma_review
      on moderation_issues (reviewed_dilemma_id, reviewed_version)
      where content_kind = 'dilemma-review' and outcome is null
  `.execute(db);
  await sql`
    create table filter_flags (
      id text primary key,
      issue_id text not null references moderation_issues (id),
      dilemma_id text not null,
      version integer not null,
      reasons jsonb not null,
      language text not null check (language in ('es', 'en', 'fr', 'de', 'it', 'pt', 'ca')),
      identity text,
      flagged_at timestamptz not null
    )
  `.execute(db);
  await sql`create index filter_flags_by_issue on filter_flags (issue_id)`.execute(db);

  // The lobbies that put a dilemma in a round, to empty the rounds of one deleted.
  await sql`
    create index room_rounds_by_dilemma on room_rounds (dilemma_id) where dilemma_id is not null
  `.execute(db);
  await sql`
    create table private_dilemma_plays (
      game_id text not null,
      dilemma_id text not null,
      version integer not null,
      positions smallint[] not null,
      reactions text[] not null,
      kept_at timestamptz not null default now(),
      primary key (game_id, dilemma_id)
    )
  `.execute(db);
  await sql`
    create index private_dilemma_plays_by_dilemma on private_dilemma_plays (dilemma_id)
  `.execute(db);
}
