import { type Kysely, sql } from 'kysely';

// A sent game lasts 24 hours, 3 days or a week: a group that does not meet does not answer within
// hours. One sent with 2 or 8 hours before gets 24, the shortest left. One whose deadline already
// ended is already closed for its members, even if the sweep has not recorded it yet: it is
// recorded as closed by its deadline, when it ended, so the longer deadline does not open it again.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table sent_games drop constraint sent_games_deadline_hours_check`.execute(db);
  await sql`
    update sent_games
    set closed_at = created_at + deadline_hours * interval '1 hour', closed_by = 'deadline'
    where closed_at is null and created_at + deadline_hours * interval '1 hour' <= now()
  `.execute(db);
  await sql`update sent_games set deadline_hours = 24 where deadline_hours < 24`.execute(db);
  await sql`
    alter table sent_games add constraint sent_games_deadline_hours_check
      check (deadline_hours in (24, 72, 168))
  `.execute(db);
}
