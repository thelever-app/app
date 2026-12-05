import { type Kysely, sql } from 'kysely';

// A vote of the day alone predicts the share of the world for each option, as in an anonymous
// room, instead of the share that votes the same. The votes kept are a day old at most: those with
// the old prediction lose it, as if given in a league.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table daily_votes drop column world_prediction`.execute(db);
  await sql`
    alter table daily_votes
      add column world_prediction integer[]
        check (
          world_prediction is null
          or (
            cardinality(world_prediction) >= 2
            and 0 <= all (world_prediction)
            and 100 >= all (world_prediction)
          )
        )
  `.execute(db);
}
