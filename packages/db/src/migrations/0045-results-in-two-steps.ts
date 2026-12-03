import { type Kysely, sql } from 'kysely';

// The results of a room now take two steps: the screens before the ranking, which each player goes
// through alone, and the ranking. Who was ready to leave a screen of a game in its results was ready
// for a step that no longer exists: nobody is, and the group waits for everyone again.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`update games set ready_to_move_on = '{}' where stage = 'results'`.execute(db);
}
