import { type Kysely, sql } from 'kysely';

// What the titles of the week of a league count of each closed day, never a vote: whether each
// member who counted voted with the minority or the majority, beside their points, and whether each
// of their predictions about another who answered was right, with its points. It hangs from the day
// and goes with its points when the week after closes. A direct migration: the days closed before
// count with neither.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`
    alter table league_day_points
      add column minority boolean not null default false,
      add column majority boolean not null default false
  `.execute(db);
  await sql`
    create table league_day_hits (
      league_id text not null,
      day text not null,
      ambience text not null check (ambience in ('classic', 'spicy')),
      member_id text not null,
      about_id text not null,
      "right" boolean not null,
      points integer not null check (points >= 0),
      primary key (league_id, day, ambience, member_id, about_id),
      foreign key (league_id, day, ambience)
        references league_days (league_id, day, ambience) on delete cascade
    )
  `.execute(db);
}
