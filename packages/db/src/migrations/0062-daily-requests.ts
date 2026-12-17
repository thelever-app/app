import { type Kysely, sql } from 'kysely';

// How many previews and saves of dilemmas each identity asked the automatic filter for on each day
// (UTC), for the daily limit, counted in every instance of the room server. Only the day in
// progress is kept: the job that closes the rooms forgets the days before. A direct migration, with
// no expand and contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table daily_requests (
      identity text not null,
      kind text not null check (kind in ('preview', 'save')),
      day text not null check (day ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      count integer not null check (count > 0),
      primary key (identity, kind, day)
    )
  `.execute(db);
}
