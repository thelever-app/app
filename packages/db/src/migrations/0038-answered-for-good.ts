import { type Kysely, sql } from 'kysely';

// Who answered a dilemma without predicting a player who was away keeps counting as answered when
// that player comes back: the game keeps it for each player and dilemma. The games already played
// answered every dilemma with all their predictions, so false is right for them.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table game_player_dilemmas add column answered boolean not null default false`.execute(
    db,
  );
}
