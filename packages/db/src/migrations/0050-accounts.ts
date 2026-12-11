import { type Kysely, sql } from 'kysely';

// The account (glossary, «Cuenta»): the identities of the devices merged into each account, which
// keep finding it. An account is kept from the first device merged into it, and each device is
// merged into a single account.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    create table account_identities (
      identity text primary key,
      account text not null,
      merged_at timestamptz not null
    )
  `.execute(db);
  await sql`create index account_identities_account on account_identities (account)`.execute(db);
}
