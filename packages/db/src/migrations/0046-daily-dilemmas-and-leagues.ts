import { type Kysely, sql } from 'kysely';

// The daily dilemmas and the leagues. Dilemas keeps the two lists of daily dilemmas the curation
// team schedules, one classic and one spicy for each date, and the vote each player gives to each
// daily dilemma, alone or in a league, until a day after its day ends everywhere.
// Partida keeps the leagues: a group of friends that lasts, its members, and each day it plays,
// with the answers until a day after it closes and the points until the week after closes.
// Days are written as text, `YYYY-MM-DD`, as the time zone of each player or league names them.
// The product analytics count the leagues too: founded, joined, left, a day answered and a
// reminder, never a vote nor a prediction, as the other events.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`
    create table daily_dilemma_schedule (
      day text not null check (day ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      ambience text not null check (ambience in ('classic', 'spicy')),
      dilemma_id text not null references dilemmas (id),
      primary key (day, ambience)
    )
  `.execute(db);

  await sql`
    create table daily_votes (
      identity text not null,
      dilemma_id text not null,
      dilemma_version integer not null,
      day text not null check (day ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      ambience text not null check (ambience in ('classic', 'spicy')),
      position integer not null check (position >= 0),
      world_prediction integer check (world_prediction between 0 and 100),
      kept_until timestamptz not null,
      primary key (identity, dilemma_id, dilemma_version)
    )
  `.execute(db);
  await sql`create index daily_votes_kept_until on daily_votes (kept_until)`.execute(db);

  await sql`
    create table leagues (
      id text primary key,
      name text not null,
      ambience text not null check (ambience in ('classic', 'spicy')),
      time_zone text not null,
      founder_member_id text not null,
      founded_at timestamptz not null,
      version integer not null
    )
  `.execute(db);
  await sql`
    create table league_members (
      league_id text not null references leagues (id) on delete cascade,
      id text not null,
      position integer not null,
      nickname text not null,
      avatar_face text not null,
      avatar_color text not null,
      identity text not null,
      joined_at timestamptz not null,
      last_answered_on text check (last_answered_on ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      taken_out boolean not null,
      primary key (league_id, id),
      unique (league_id, position),
      unique (league_id, identity)
    )
  `.execute(db);
  await sql`create index league_members_by_identity on league_members (identity)`.execute(db);

  await sql`
    create table league_days (
      league_id text not null references leagues (id) on delete cascade,
      day text not null check (day ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      time_zone text not null,
      dilemma_id text not null,
      dilemma_version integer not null,
      option_ids text[] not null,
      closed_at timestamptz,
      version integer not null,
      primary key (league_id, day)
    )
  `.execute(db);
  await sql`
    create table league_day_answers (
      league_id text not null,
      day text not null,
      member_id text not null,
      position integer not null,
      vote text not null,
      answered_at timestamptz not null,
      primary key (league_id, day, member_id),
      foreign key (league_id, day) references league_days (league_id, day) on delete cascade
    )
  `.execute(db);
  await sql`
    create table league_day_predictions (
      league_id text not null,
      day text not null,
      member_id text not null,
      position integer not null,
      player_id text not null,
      vote text not null,
      primary key (league_id, day, member_id, player_id),
      foreign key (league_id, day, member_id)
        references league_day_answers (league_id, day, member_id) on delete cascade
    )
  `.execute(db);
  await sql`
    create table league_day_points (
      league_id text not null,
      day text not null,
      member_id text not null,
      points integer not null check (points >= 0),
      primary key (league_id, day, member_id),
      foreign key (league_id, day) references league_days (league_id, day) on delete cascade
    )
  `.execute(db);

  // Who reported the dilemma of the day, so the menu says so: the report itself goes to Moderation.
  await sql`
    create table league_day_reports (
      league_id text not null,
      day text not null,
      member_id text not null,
      position integer not null,
      primary key (league_id, day, member_id),
      foreign key (league_id, day) references league_days (league_id, day) on delete cascade
    )
  `.execute(db);

  await sql`alter table analytics_events drop constraint analytics_events_kind_check`.execute(db);
  await sql`
    alter table analytics_events add constraint analytics_events_kind_check check (kind in (
      'first-visit', 'room-created', 'room-joined', 'game-started', 'game-ended',
      'sent-game-sent', 'sent-game-claimed', 'sent-game-finished', 'sent-game-closed',
      'sent-game-shared', 'league-founded', 'league-joined', 'league-left', 'league-answered',
      'league-reminded'
    ))
  `.execute(db);
}
