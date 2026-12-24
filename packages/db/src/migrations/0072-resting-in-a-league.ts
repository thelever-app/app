import { type Kysely, sql } from 'kysely';

// A member of a league may rest: the league does not wait for them, and they keep their points,
// until they answer. Nobody rests before, and the server that runs until the deploy ends still
// writes its rows.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table league_members add column resting boolean not null default false
  `.execute(db);
}
