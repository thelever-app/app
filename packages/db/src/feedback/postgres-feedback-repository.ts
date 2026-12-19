import { Feedback, type FeedbackRepository } from '@thelever-app/feedback';
import type { Kysely } from 'kysely';
import type { FeedbackTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The feedback of the players, one row each. */
export class PostgresFeedbackRepository implements FeedbackRepository {
  readonly #db: Kysely<FeedbackTables>;

  constructor(db: Kysely<FeedbackTables>) {
    this.#db = db;
  }

  async save(feedback: Feedback): Promise<void> {
    const {
      id,
      identity,
      givenAt,
      rating,
      improvements,
      comment,
      moment,
      language,
      ambience,
      webVersion,
    } = feedback.toSnapshot();
    await this.#executor()
      .insertInto('feedback')
      .values({
        id,
        identity,
        given_at: givenAt,
        rating,
        improvements,
        comment,
        moment,
        language,
        ambience,
        web_version: webVersion,
      })
      .execute();
  }

  async ofIdentity(identity: string): Promise<Feedback[]> {
    const rows = await this.#executor()
      .selectFrom('feedback')
      .selectAll()
      .where('identity', '=', identity)
      .orderBy('given_at')
      .orderBy('id')
      .execute();
    return rows.map((row) =>
      Feedback.fromSnapshot({
        id: row.id,
        identity: row.identity,
        givenAt: row.given_at,
        rating: row.rating,
        improvements: row.improvements,
        comment: row.comment,
        moment: row.moment,
        language: row.language,
        ambience: row.ambience,
        webVersion: row.web_version,
      }),
    );
  }

  async erase(identity: string): Promise<void> {
    await this.#executor().deleteFrom('feedback').where('identity', '=', identity).execute();
  }

  #executor(): Kysely<FeedbackTables> {
    return currentTransaction<FeedbackTables>() ?? this.#db;
  }
}
