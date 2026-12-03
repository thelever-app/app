import { type Kysely, sql } from 'kysely';

// A sent game lasts 2, 8 or 24 hours: nobody waits days for a vote of the group. One sent with 48
// hours or a week before keeps 24, the longest left, so it can still be read.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table sent_games drop constraint sent_games_deadline_hours_check`.execute(db);
  await sql`update sent_games set deadline_hours = 24 where deadline_hours > 24`.execute(db);
  await sql`
    alter table sent_games add constraint sent_games_deadline_hours_check
      check (deadline_hours in (2, 8, 24))
  `.execute(db);
}
