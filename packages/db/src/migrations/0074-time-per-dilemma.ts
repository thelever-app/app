import { type Kysely, sql } from 'kysely';

// A room gives 45, 90, 120 or 180 seconds per dilemma: in a big group, 90 were not enough to predict
// everyone. A room of 30 or 60 seconds gets the next time up. A game keeps the time it started with.
// The server that runs until the deploy ends offers 30 and 60 still, and saving a room with them
// fails: were they taken, the next server could not read that room.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table rooms drop constraint rooms_time_per_dilemma`.execute(db);
  await sql`
    update rooms
    set time_per_dilemma_seconds = case time_per_dilemma_seconds when 30 then 45 else 90 end
    where time_per_dilemma_seconds in (30, 60)
  `.execute(db);
  await sql`
    alter table rooms add constraint rooms_time_per_dilemma
      check (time_per_dilemma_seconds in (45, 90, 120, 180))
  `.execute(db);
  await sql`
    alter table games
      drop constraint games_time_per_dilemma,
      add constraint games_time_per_dilemma
        check (time_per_dilemma_seconds in (30, 45, 60, 90, 120, 180))
  `.execute(db);
}
