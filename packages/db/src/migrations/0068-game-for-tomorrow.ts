import { type Kysely, sql } from 'kysely';

// At the end of the game of a room, a player sends the group a game to go on tomorrow, for everyone
// who has played in the room: the room keeps who played its games before, as they were in it, and
// which game was sent. Its id points to nothing: the sent game is deleted on its own, a day after
// it closes. And a member of a sent game may have the nickname kept for a device until someone
// claims it. Nobody has any of it before.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table rooms add column game_for_tomorrow_id text`.execute(db);
  await sql`
    create table room_past_players (
      room_id text not null references rooms (id) on delete cascade,
      identity text not null,
      position integer not null,
      nickname text not null,
      avatar_face text not null,
      avatar_hair text not null,
      avatar_color text not null,
      under_eighteen boolean not null,
      primary key (room_id, identity),
      unique (room_id, position)
    )
  `.execute(db);
  // Deleting the data of an identity finds every room it played in.
  await sql`create index room_past_players_by_identity on room_past_players (identity)`.execute(db);
  await sql`
    alter table sent_game_members
      add column kept_for text,
      add constraint sent_game_members_kept_while_free check (identity is null or kept_for is null)
  `.execute(db);
  await sql`
    create index sent_game_members_by_kept_for on sent_game_members (kept_for)
    where kept_for is not null
  `.execute(db);
}
