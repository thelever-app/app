import { type Kysely, sql } from 'kysely';

// A member of a sent game may sit out: the group no longer waits for them, and they may play again
// while it is open. Nobody sat out before.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table sent_game_members add column sitting_out boolean not null default false
  `.execute(db);
}
