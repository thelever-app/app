import { type Kysely, sql } from 'kysely';

// What players tell the team, kept 13 months and tied to their identity; and the analytics fact
// of when they were asked, without what they answered.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table feedback (
      id text primary key,
      identity text not null,
      given_at timestamptz not null,
      rating integer not null check (rating between 1 and 5),
      comment text check (char_length(comment) between 1 and 500),
      moment text not null check (moment in ('game-end', 'daily-result', 'settings')),
      language text not null check (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
      ambience text,
      web_version text
    )
  `.execute(db);
  await sql`create index feedback_by_identity on feedback (identity, given_at)`.execute(db);
  await sql`create index feedback_by_date on feedback (given_at)`.execute(db);

  await sql`alter table analytics_events drop constraint analytics_events_kind_check`.execute(db);
  await sql`
    alter table analytics_events add constraint analytics_events_kind_check check (kind in (
      'first-visit', 'room-created', 'room-joined', 'game-started', 'game-ended',
      'sent-game-sent', 'sent-game-claimed', 'sent-game-finished', 'sent-game-closed',
      'sent-game-shared', 'league-founded', 'league-joined', 'league-left', 'league-answered',
      'league-reminded', 'feedback-offered'
    ))
  `.execute(db);
}
