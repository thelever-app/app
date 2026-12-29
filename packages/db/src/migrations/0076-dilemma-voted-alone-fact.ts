import { type Kysely, sql } from 'kysely';

// The analytics fact of voting a dilemma alone from its link or from its page of the public web.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table analytics_events drop constraint analytics_events_kind_check`.execute(db);
  await sql`
    alter table analytics_events add constraint analytics_events_kind_check check (kind in (
      'first-visit', 'room-created', 'room-joined', 'game-started', 'game-ended',
      'sent-game-sent', 'sent-game-claimed', 'sent-game-finished', 'sent-game-closed',
      'sent-game-shared', 'league-founded', 'league-joined', 'league-left', 'league-answered',
      'league-reminded', 'feedback-offered', 'install-offered', 'install-accepted',
      'daily-voted-alone', 'catalog-opened', 'catalog-voted-alone', 'thelever-shared',
      'dilemma-voted-alone'
    ))
  `.execute(db);
}
