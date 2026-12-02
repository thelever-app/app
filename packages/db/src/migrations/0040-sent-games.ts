import { type Kysely, sql } from 'kysely';

// The sent game (glossary, «Partida enviada»): a game a sender sends to their group, with fixed
// members and no room. Its id is the secret of its link. Everything hangs from it and goes with it
// a day after it closes (RES-83): its dilemmas, its members, how each one plays each dilemma and
// their answers, each with its seal.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    create table sent_games (
      id text primary key,
      sender_member_id text not null,
      version integer not null,
      ambience text not null check (ambience in ('classic', 'spicy', 'no-filter', 'custom')),
      variant text not null check (variant in ('nominal', 'anonymous')),
      adults_only boolean not null,
      compromising_dilemmas boolean not null,
      dilemma_language text not null,
      new_dilemmas boolean not null,
      rounds jsonb not null,
      deadline_hours integer not null check (deadline_hours in (24, 48, 168)),
      deadline_text text not null,
      created_at timestamptz not null,
      closed_at timestamptz,
      closed_by text check (closed_by in ('everyone', 'deadline')),
      check ((closed_at is null) = (closed_by is null))
    )
  `.execute(db);
  await sql`create index sent_games_open on sent_games (created_at) where closed_at is null`.execute(
    db,
  );
  await sql`create index sent_games_closed on sent_games (closed_at) where closed_at is not null`.execute(
    db,
  );
  await sql`
    create table sent_game_dilemmas (
      sent_game_id text not null references sent_games (id) on delete cascade,
      position integer not null,
      dilemma_id text not null,
      dilemma_version integer not null,
      option_ids text[] not null,
      has_gap boolean not null,
      fixed_order boolean not null,
      person_in_the_gap text,
      primary key (sent_game_id, position),
      unique (sent_game_id, dilemma_id)
    )
  `.execute(db);
  await sql`
    create table sent_game_members (
      sent_game_id text not null references sent_games (id) on delete cascade,
      id text not null,
      position integer not null,
      nickname text not null,
      avatar_face text not null,
      avatar_color text not null,
      identity text,
      primary key (sent_game_id, id),
      unique (sent_game_id, position)
    )
  `.execute(db);
  // A device claims one nickname of a sent game at most.
  await sql`
    create unique index sent_game_members_identity on sent_game_members (sent_game_id, identity)
    where identity is not null
  `.execute(db);
  await sql`create index sent_game_members_by_identity on sent_game_members (identity)`.execute(db);
  await sql`
    create table sent_game_member_dilemmas (
      sent_game_id text not null references sent_games (id) on delete cascade,
      member_id text not null,
      dilemma_id text not null,
      option_order text[] not null,
      reported text check (reported in ('offensive', 'other')),
      skipped boolean not null default false,
      primary key (sent_game_id, member_id, dilemma_id)
    )
  `.execute(db);
  await sql`
    create table sent_game_answers (
      sent_game_id text not null references sent_games (id) on delete cascade,
      member_id text not null,
      dilemma_id text not null,
      vote text,
      game_consent_version text not null,
      research_consent_version text,
      commercial_licence_consent_version text,
      under_eighteen boolean not null,
      objects_to_analytics boolean not null,
      vote_predictions jsonb not null,
      distribution_prediction jsonb,
      ready boolean not null,
      option_order text[] not null,
      language text,
      primary key (sent_game_id, member_id, dilemma_id)
    )
  `.execute(db);
}
