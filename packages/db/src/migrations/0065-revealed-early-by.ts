import { type Kysely, sql } from 'kysely';

// Any player reveals the dilemma of a round early, not only the host, and the round keeps who did;
// what the host revealed before is kept as revealed early, by nobody named. A direct migration,
// with no expand and contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`alter table games drop constraint games_round_revealed_by`.execute(db);
  await sql`update games set round_revealed_by = 'early' where round_revealed_by = 'host'`.execute(
    db,
  );
  await sql`
    alter table games
      add column round_revealed_early_by text,
      add constraint games_round_revealed_by check (
        round_revealed_by in ('everyone', 'time', 'early')
      ),
      add constraint games_round_revealed_early_by check (
        round_revealed_early_by is null or round_revealed_by = 'early'
      )
  `.execute(db);
}
