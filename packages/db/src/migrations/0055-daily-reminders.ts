import { type Kysely, sql } from 'kysely';

// The daily reminder of each identity, once offered: off while it has no subscription, and then
// where its notices go, on the clock and in the language of the device.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table daily_reminders (
      identity text primary key,
      endpoint text check (endpoint like 'https://%'),
      p256dh text,
      auth text,
      time_zone text not null,
      language text not null check (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
      last_notified_on text check (last_notified_on ~ '^\\d{4}-\\d{2}-\\d{2}$'),
      unopened_in_a_row integer not null check (unopened_in_a_row >= 0),
      check ((endpoint is null) = (p256dh is null) and (endpoint is null) = (auth is null))
    )
  `.execute(db);
  await sql`create index daily_reminders_on on daily_reminders (identity) where endpoint is not null`.execute(
    db,
  );
  // Who turned the notices on in a browser, as after signing out on it.
  await sql`create index daily_reminders_endpoint on daily_reminders (endpoint) where endpoint is not null`.execute(
    db,
  );
}
