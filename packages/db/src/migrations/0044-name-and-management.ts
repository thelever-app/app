import { type Kysely, sql } from 'kysely';

// A sent game may have a name, which its sender gives it. Its sender may take out a member still
// missing, who cannot play again, and close it before its deadline: a third reason it closes.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table sent_games
      add column name text check (char_length(name) between 1 and 40),
      drop constraint sent_games_closed_by_check,
      add constraint sent_games_closed_by_check
        check (closed_by in ('everyone', 'deadline', 'sender'))
  `.execute(db);
  await sql`
    alter table sent_game_members add column taken_out boolean not null default false
  `.execute(db);
}
