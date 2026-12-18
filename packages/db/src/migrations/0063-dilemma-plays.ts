import { type Kysely, sql } from 'kysely';

// What the games played of each dilemma they revealed, without who, now of every dilemma and of the
// sent games too: it gives the statistics and the rating of the catalog. The plays kept of the
// private dilemmas stay. A direct migration, with no expand and contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`alter table private_dilemma_plays rename to dilemma_plays`.execute(db);
  await sql`
    alter index private_dilemma_plays_by_dilemma rename to dilemma_plays_by_dilemma
  `.execute(db);
  await sql`
    alter table dilemma_plays rename constraint private_dilemma_plays_pkey to dilemma_plays_pkey
  `.execute(db);
}
