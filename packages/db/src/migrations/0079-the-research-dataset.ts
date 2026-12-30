import { type Kysely, sql } from 'kysely';

// The research dataset, in a schema of its own so nobody who reads the app reads it too: each
// record with its event as the contract writes it, and the day it entered. What finds the records
// of a player is taken from the event, never written apart: whose it is, whose vote it predicts or
// reacts to, and whose name took the gap. The log of the consent gate tells what it let in and what
// it left out and why, and never who.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`create schema research`.execute(db);
  await sql`
    create table research.records (
      id bigint generated always as identity primary key,
      event jsonb not null,
      entered_on date not null,
      kind text not null generated always as (event ->> 'kind') stored,
      game text generated always as (event ->> 'game') stored,
      research_id text generated always as (event ->> 'researchId') stored,
      about_research_id text generated always as (
        coalesce(event #>> '{prediction,about}', event #>> '{to,of}')
      ) stored,
      gap_research_id text generated always as (event #>> '{gap,researchId}') stored
    )
  `.execute(db);
  await sql`create index records_game on research.records (game)`.execute(db);
  await sql`create index records_entered_on on research.records (entered_on)`.execute(db);
  await sql`
    create index records_research_id on research.records (research_id)
      where research_id is not null
  `.execute(db);
  await sql`
    create index records_about_research_id on research.records (about_research_id)
      where about_research_id is not null
  `.execute(db);
  await sql`
    create index records_gap_research_id on research.records (gap_research_id)
      where gap_research_id is not null
  `.execute(db);
  await sql`
    create table research.gate_decisions (
      id bigint generated always as identity primary key,
      decided_on date not null,
      played_in text not null check (played_in in ('room', 'sent-game', 'league', 'alone')),
      outcome text not null check (outcome in ('entered', 'left-out')),
      consent_version integer,
      reason text check (
        reason in ('no-consent', 'under-eighteen', 'nobody-behind', 'about-outside')
      ),
      events integer not null check (events > 0),
      check ((outcome = 'entered') = (consent_version is not null)),
      check ((outcome = 'left-out') = (reason is not null))
    )
  `.execute(db);
}
