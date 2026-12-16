import { type Kysely, sql } from 'kysely';

// Four ambiences: Classic no filter joins, and No filter becomes Spicy no filter, with the same
// configuration. A room keeps no ambience, so only the games and the sent games that recorded it
// change. A direct migration, with no expand and contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  for (const table of ['games', 'sent_games']) {
    await sql`alter table ${sql.table(table)} drop constraint ${sql.id(`${table}_ambience_check`)}`.execute(
      db,
    );
    await sql`
      update ${sql.table(table)} set ambience = 'spicy-no-filter' where ambience = 'no-filter'
    `.execute(db);
    await sql`
      alter table ${sql.table(table)} add constraint ${sql.id(`${table}_ambience_check`)}
        check (ambience in ('classic', 'classic-no-filter', 'spicy', 'spicy-no-filter', 'custom'))
    `.execute(db);
  }
}
