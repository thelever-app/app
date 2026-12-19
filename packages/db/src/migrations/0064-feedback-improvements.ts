import { type Kysely, sql } from 'kysely';

// What the player would improve, from the list of the feedback: the feedback given before has none.
// A direct migration, with no expand and contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter table feedback
      add column improvements text[] not null default '{}',
      add constraint feedback_improvements_check check (
        improvements <@ array['dilemmas', 'predictions', 'rules', 'inviting', 'errors', 'other']
      )
  `.execute(db);
}
