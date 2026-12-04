import { type Kysely, sql } from 'kysely';

// How many each member of a sent game predicts: everyone, as every sent game so far, or 3 per
// dilemma, which only a nominal game may.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table sent_games
      add column predictions text not null default 'everyone'
        check (predictions in ('everyone', 'three-per-dilemma')),
      add constraint sent_games_predictions_nominal_check
        check (predictions = 'everyone' or variant = 'nominal')
  `.execute(db);
}
