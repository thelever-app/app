import type { DailyAmbience, DailyVote, DailyVoteRepository } from '@thelever-app/dilemmas';
import { type Kysely, type Selectable, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

export class PostgresDailyVoteRepository implements DailyVoteRepository {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async save(vote: DailyVote): Promise<void> {
    const row = {
      day: vote.day,
      ambience: vote.ambience,
      position: vote.position,
      world_prediction: vote.worldPrediction && [...vote.worldPrediction],
      world_seen: vote.worldSeen,
      kept_until: vote.keptUntil,
    };
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .insertInto('daily_votes')
      .values({
        identity: vote.identity,
        dilemma_id: vote.dilemmaId,
        dilemma_version: vote.version,
        ...row,
      })
      // The same day keeps its prediction and its mark, which a copy read before them would undo.
      .onConflict((conflict) =>
        conflict.columns(['identity', 'dilemma_id', 'dilemma_version']).doUpdateSet({
          ...row,
          world_prediction: sql`case when daily_votes.day = excluded.day then coalesce(excluded.world_prediction, daily_votes.world_prediction) else excluded.world_prediction end`,
          world_seen: sql`(daily_votes.day = excluded.day and daily_votes.world_seen) or excluded.world_seen`,
        }),
      )
      .execute();
  }

  async find(identity: string, dilemmaId: string, version: number): Promise<DailyVote | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_votes')
      .selectAll()
      .where('identity', '=', identity)
      .where('dilemma_id', '=', dilemmaId)
      .where('dilemma_version', '=', version)
      .executeTakeFirst();
    return row && voteOf(row);
  }

  async findOf(identity: string): Promise<DailyVote[]> {
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_votes')
      .selectAll()
      .where('identity', '=', identity)
      .orderBy('day')
      .orderBy('ambience')
      .execute();
    return rows.map(voteOf);
  }

  async findOfDay(day: string, ambience: DailyAmbience): Promise<DailyVote[]> {
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('daily_votes')
      .selectAll()
      .where('day', '=', day)
      .where('ambience', '=', ambience)
      .orderBy('identity')
      .execute();
    return rows.map(voteOf);
  }

  async forgetKeptUntilBefore(at: Date): Promise<number> {
    const result = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('daily_votes')
      .where('kept_until', '<', at)
      .executeTakeFirst();
    return Number(result.numDeletedRows);
  }

  async forgetOf(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('daily_votes')
      .where('identity', '=', identity)
      .execute();
  }
}

function voteOf(row: Selectable<DilemmasTables['daily_votes']>): DailyVote {
  return {
    identity: row.identity,
    day: row.day,
    ambience: row.ambience,
    dilemmaId: row.dilemma_id,
    version: row.dilemma_version,
    position: row.position,
    worldPrediction: row.world_prediction,
    worldSeen: row.world_seen,
    keptUntil: new Date(row.kept_until),
  };
}
