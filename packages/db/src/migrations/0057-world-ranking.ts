import { type Kysely, sql } from 'kysely';

// The world ranking of the daily dilemma: the world points of each identity in each daily
// dilemma, fixed when its day ends everywhere, and the world nickname and avatar each one chose to
// show in it. A vote of the day remembers whether its player saw how the world voted, after which
// a vote given in a league can no longer predict it. A direct migration, with no expand and contract.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table daily_votes add column world_seen boolean not null default false`.execute(
    db,
  );
  await sql`create index daily_votes_by_day on daily_votes (day, ambience)`.execute(db);
  await sql`
    create table world_points (
      identity text not null,
      day text not null check (day ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      ambience text not null check (ambience in ('classic', 'spicy')),
      points integer not null check (points between 0 and 100),
      primary key (identity, day, ambience)
    )
  `.execute(db);
  await sql`create index world_points_by_week on world_points (ambience, day)`.execute(db);
  await sql`
    create table world_nicknames (
      id text primary key,
      identity text not null unique,
      nickname text not null check (length(nickname) between 1 and 20),
      avatar_face text not null check (avatar_face ~ '^face-(0[1-9]|[1-3][0-9]|4[0-6])$'),
      avatar_hair text not null check (avatar_hair ~ '^hair-(0[1-9]|[1-5][0-9]|60)$'),
      avatar_color text not null check (
        avatar_color in ('mustard', 'turquoise', 'cinnamon', 'lilac', 'sky', 'coral', 'lime', 'pink')
      )
    )
  `.execute(db);
}
