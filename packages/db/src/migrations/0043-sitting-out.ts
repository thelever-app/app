import { type Kysely, sql } from 'kysely';

// A member of a sent game may sit out: the group no longer waits for them, and they may play again
// while it is open. Nobody sat out before. And the avatar the device chose on claiming a nickname is
// kept apart from the one the member was sent with, which comes back when the device lets go of
// the nickname; the members claimed before keep theirs as the one sent.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table sent_game_members
      add column sitting_out boolean not null default false,
      add column chosen_avatar_face text,
      add column chosen_avatar_color text,
      add constraint sent_game_members_chosen_avatar_check
        check ((chosen_avatar_face is null) = (chosen_avatar_color is null))
  `.execute(db);
}
