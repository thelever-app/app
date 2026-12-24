import { type Kysely, sql } from 'kysely';

// Who played a day of a league and had not answered when it closed, kept with the day: who rests or
// is inactive later does not change it. Nobody in the days before, and the server that runs until
// the deploy ends still writes its rows.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table league_days add column did_not_answer text[] not null default '{}'
  `.execute(db);
}
