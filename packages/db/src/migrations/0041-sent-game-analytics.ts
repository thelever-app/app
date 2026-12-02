import { type Kysely, sql } from 'kysely';

// The product analytics count the sent games too (RF-224): sent, a nickname claimed, a member who
// finished, its closing and a reminder or the result shared. Never a vote, a prediction nor which
// dilemmas are played, as the other events.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table analytics_events drop constraint analytics_events_kind_check`.execute(db);
  await sql`
    alter table analytics_events add constraint analytics_events_kind_check check (kind in (
      'first-visit', 'room-created', 'room-joined', 'game-started', 'game-ended',
      'sent-game-sent', 'sent-game-claimed', 'sent-game-finished', 'sent-game-closed',
      'sent-game-shared'
    ))
  `.execute(db);
}
