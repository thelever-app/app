import { type Kysely, sql } from 'kysely';

// A player expelled from the lobby may ask to come back, as the player they were: the room keeps,
// of each one, who they were, in the order they were expelled, whether the host already said no,
// and the request while they wait. Who was expelled before keeps none of it: the room lets them
// back in under its generic nickname.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table room_expelled_identities
      add column position integer not null default 0,
      add column player_id text,
      add column nickname text,
      add column avatar_face text,
      add column avatar_color text,
      add column refused boolean not null default false,
      add column requested_at timestamptz,
      add column seen_at timestamptz
  `.execute(db);
}
