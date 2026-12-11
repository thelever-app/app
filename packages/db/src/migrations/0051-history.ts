import { type Kysely, sql } from 'kysely';

// The history (glossary, «Historial»): the games kept in each account, each whole, with its ranking
// apart so that whoever deletes their data stays there without a nickname; who each identity was
// in the games whose room is gone; and the players whose identity was forgotten, ids that tell no
// one, which each device asks about to show them without a nickname in the history it keeps.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    create table history_entries (
      identity text not null,
      game_id text not null,
      played_at timestamptz not null,
      variant text not null check (variant in ('nominal', 'anonymous')),
      player_count integer not null,
      player_id text not null,
      position integer not null,
      dilemmas jsonb not null,
      primary key (identity, game_id)
    )
  `.execute(db);
  await sql`create index history_entries_latest on history_entries (identity, played_at desc)`.execute(
    db,
  );
  await sql`
    create table history_ranking (
      identity text not null,
      game_id text not null,
      player_id text not null,
      rank integer not null,
      position integer not null,
      nickname text,
      avatar_face text not null,
      avatar_color text not null,
      primary key (identity, game_id, player_id),
      foreign key (identity, game_id) references history_entries (identity, game_id) on delete cascade
    )
  `.execute(db);
  await sql`create index history_ranking_player on history_ranking (player_id)`.execute(db);
  await sql`
    create table history_players (
      player_id text primary key,
      identity text not null
    )
  `.execute(db);
  await sql`create index history_players_identity on history_players (identity)`.execute(db);
  await sql`create table history_forgotten_players (player_id text primary key)`.execute(db);
}
