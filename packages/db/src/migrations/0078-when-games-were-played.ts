import { type Kysely, sql } from 'kysely';

// A game keeps when it started and when it ended, and what revealed each of its dilemmas, not only
// the one of its round; and a room keeps which players were each identity that played its games
// before, so what they answered can still be told to be theirs once they are gone, also when they were
// expelled since. Nothing is known
// of the games and the players before this: what they lack stays empty until they are deleted.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table games
      add column started_at timestamptz,
      add column ended_at timestamptz
  `.execute(db);
  await sql`
    alter table game_dilemmas
      add column revealed_by text,
      add constraint game_dilemmas_revealed_by check (
        revealed_by in ('everyone', 'time', 'early')
      )
  `.execute(db);
  await sql`
    alter table room_past_players
      add column player_ids text[] not null default '{}',
      add column expelled boolean not null default false
  `.execute(db);
}
