import type {
  CountedDilemma,
  DilemmaAnswers,
  DilemmaPlay,
  DilemmaPlayCounts,
  DilemmaPlayQueries,
  PlayedVersion,
} from '@thelever-app/game';
import { type Kysely, type RawBuilder, sql, type Transaction } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/**
 * What a game of a room or a sent game played of each dilemma, replacing what it had played before,
 * and keeping when it was first kept.
 */
export async function keepDilemmaPlays(
  db: Transaction<GameTables>,
  gameId: string,
  plays: readonly DilemmaPlay[],
): Promise<void> {
  if (plays.length === 0) return;
  await db
    .insertInto('dilemma_plays')
    .values(
      plays.map(({ dilemmaId, version, positions, reactions }) => ({
        game_id: gameId,
        dilemma_id: dilemmaId,
        version,
        positions: [...positions],
        reactions: [...reactions],
      })),
    )
    .onConflict((conflict) =>
      conflict.columns(['game_id', 'dilemma_id']).doUpdateSet((eb) => ({
        version: eb.ref('excluded.version'),
        positions: eb.ref('excluded.positions'),
        reactions: eb.ref('excluded.reactions'),
      })),
    )
    .execute();
}

/** The reads of the rows the repositories of the games and of the sent games keep of the dilemmas they played. */
export class PostgresDilemmaPlays implements DilemmaPlayQueries {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<DilemmaPlayCounts> {
    const dilemmaIds = [...new Set(current.map(({ dilemmaId }) => dilemmaId))];
    if (dilemmaIds.length === 0) return { games: 0, answers: 0, reactions: [], currentAnswers: [] };
    const db = currentTransaction<GameTables>() ?? this.#db;
    const plays = await db
      .selectFrom('dilemma_plays')
      .select(['game_id', 'dilemma_id', 'version', 'positions'])
      .where('dilemma_id', 'in', dilemmaIds)
      .orderBy('kept_at')
      .orderBy('game_id')
      .orderBy('dilemma_id')
      .execute();
    const reactions = await db
      .selectFrom('dilemma_plays')
      .select([
        sql<string>`unnest(reactions)`.as('reaction'),
        sql<number>`count(*)::integer`.as('count'),
      ])
      .where('dilemma_id', 'in', dilemmaIds)
      .groupBy(sql`1`)
      .orderBy(sql`2`, 'desc')
      .orderBy(sql`1`)
      .execute();
    const isCurrent = ({ dilemma_id, version }: (typeof plays)[number]) =>
      current.some((played) => played.dilemmaId === dilemma_id && played.version === version);
    return {
      games: new Set(plays.map(({ game_id }) => game_id)).size,
      answers: plays.reduce((sum, { positions }) => sum + positions.length, 0),
      reactions,
      currentAnswers: plays.filter(isCurrent).flatMap(({ positions }) => positions),
    };
  }

  async answersOf(dilemmas: readonly CountedDilemma[]): Promise<readonly DilemmaAnswers[]> {
    if (dilemmas.length === 0) return [];
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('dilemma_plays')
      .select([
        'dilemma_id',
        sql<number>`sum(coalesce(array_length(positions, 1), 0))::integer`.as('answers'),
      ])
      .where(counted(dilemmas))
      .groupBy('dilemma_id')
      .having(sql`sum(coalesce(array_length(positions, 1), 0))`, '>', 0)
      .orderBy('dilemma_id')
      .execute();
    return rows.map(({ dilemma_id, answers }) => ({ dilemmaId: dilemma_id, answers }));
  }
}

/** Whether a row, of a play or of a like, is of one of those dilemmas, at the version given if any. */
export function counted(dilemmas: readonly CountedDilemma[]): RawBuilder<boolean> {
  return sql<boolean>`exists (
    select 1
    from unnest(
      ${dilemmas.map(({ dilemmaId }) => dilemmaId)}::text[],
      ${dilemmas.map(({ version }) => version ?? null)}::integer[]
    ) as counted (id, number)
    where counted.id = dilemma_id and (counted.number is null or counted.number = version)
  )`;
}
