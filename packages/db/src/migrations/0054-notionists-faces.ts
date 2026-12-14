import { type Kysely, sql } from 'kysely';

// Sixteen more faces, those of Notionists drawn on the head of Open Peeps: a player of a room may
// have the faces from 1 to 46. A direct migration, with no expand and contract.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table room_players
      drop constraint room_players_avatar_face,
      add constraint room_players_avatar_face
        check (avatar_face ~ '^face-(0[1-9]|[1-3][0-9]|4[0-6])$')
  `.execute(db);
}
