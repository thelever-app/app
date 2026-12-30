import { type Kysely, sql } from 'kysely';

// What each adult answered to the research question: the research consent and the commercial
// licence consent, each with its version, when it was given and when it was withdrawn; when the
// question was answered and when the reminder was shown. And the research ids, apart: the one in
// use while the research consent stands, and the retired ones until their research records are
// deleted. A research id is random and all a research record carries of who played. The deletion log
// keeps too when each of the two consents was withdrawn, to do it again after a restore.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table research_consents (
      identity text primary key,
      research_version integer,
      research_given_at timestamptz,
      research_withdrawn_at timestamptz,
      commercial_licence_version integer,
      commercial_licence_given_at timestamptz,
      commercial_licence_withdrawn_at timestamptz,
      answered_at timestamptz,
      reminded_at timestamptz,
      check ((research_version is null) = (research_given_at is null)),
      check ((commercial_licence_version is null) = (commercial_licence_given_at is null))
    )
  `.execute(db);
  await sql`
    create table research_ids (
      research_id text primary key,
      identity text not null,
      retired_at timestamptz
    )
  `.execute(db);
  await sql`
    create unique index research_ids_in_use on research_ids (identity) where retired_at is null
  `.execute(db);
  await sql`create index research_ids_identity on research_ids (identity)`.execute(db);
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table data_deletions
      drop constraint data_deletions_reason_check,
      add constraint data_deletions_reason_check check (reason in (
        'request', 'game-consent-withdrawn', 'research-consent-withdrawn',
        'commercial-licence-consent-withdrawn', 'inactivity'
      ))
  `.execute(db);
}
