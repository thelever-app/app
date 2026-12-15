import {
  type DailyAmbience,
  lastDayOf,
  type WorldPoints,
  type WorldPointsRepository,
  type WorldRankingQueries,
  type WorldStanding,
} from '@thelever-app/dilemmas';
import { type Kysely, sql } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The points each statement keeps. */
const KEPT_AT_ONCE = 1000;

export class PostgresWorldPointsRepository implements WorldPointsRepository, WorldRankingQueries {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async keep(points: readonly WorldPoints[]): Promise<void> {
    const db = currentTransaction<DilemmasTables>() ?? this.#db;
    // In parts: one statement of PostgreSQL takes 65535 values at most, four for each.
    for (let start = 0; start < points.length; start += KEPT_AT_ONCE) {
      await db
        .insertInto('world_points')
        .values(
          points
            .slice(start, start + KEPT_AT_ONCE)
            .map(({ identity, day, ambience, points: scored }) => ({
              identity,
              day,
              ambience,
              points: scored,
            })),
        )
        .onConflict((conflict) => conflict.columns(['identity', 'day', 'ambience']).doNothing())
        .execute();
    }
  }

  async findOf(identity: string): Promise<WorldPoints[]> {
    return (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('world_points')
      .select(['identity', 'day', 'ambience', 'points'])
      .where('identity', '=', identity)
      .orderBy('day')
      .orderBy('ambience')
      .execute();
  }

  async forgetDaysBefore(day: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('world_points')
      .where('day', '<', day)
      .execute();
  }

  async forgetOf(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('world_points')
      .where('identity', '=', identity)
      .execute();
  }

  async standings({
    ambience,
    week,
    identity,
    upTo,
  }: {
    readonly ambience: DailyAmbience;
    readonly week: string;
    readonly identity: string;
    readonly upTo: number;
  }): Promise<{
    readonly players: number;
    readonly first: readonly WorldStanding[];
    readonly mine: WorldStanding | null;
  }> {
    const db = currentTransaction<DilemmasTables>() ?? this.#db;
    const totals = db
      .selectFrom('world_points')
      .select(['identity', sql<number>`sum(points)::int`.as('points')])
      .where('ambience', '=', ambience)
      .where('day', '>=', week)
      .where('day', '<=', lastDayOf(week))
      .groupBy('identity');
    const { players } = await db
      .selectFrom(totals.as('totals'))
      .select(sql<number>`count(*)::int`.as('players'))
      .executeTakeFirstOrThrow();
    const standings = await db
      .selectFrom(
        db
          .selectFrom(totals.as('totals'))
          .select([
            'identity',
            'points',
            sql<number>`rank() over (order by points desc)::int`.as('place'),
          ])
          .as('ranked'),
      )
      .selectAll()
      .where((where) => where.or([where('place', '<=', upTo), where('identity', '=', identity)]))
      .orderBy('place')
      .orderBy('identity')
      .execute();
    return {
      players,
      first: standings.filter(({ place }) => place <= upTo),
      mine: standings.find((standing) => standing.identity === identity) ?? null,
    };
  }
}
