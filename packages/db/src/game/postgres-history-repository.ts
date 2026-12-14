import type { HistoryEntry, HistoryRepository } from '@thelever-app/game';
import type { Kysely } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The history of each account, with its ranking apart, and who each identity was. */
export class PostgresHistoryRepository implements HistoryRepository {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async keep(identity: string, entries: readonly HistoryEntry[]): Promise<void> {
    if (entries.length === 0) return;
    const db = this.#reader();
    const kept = await db
      .insertInto('history_entries')
      .values(
        entries.map((entry) => ({
          identity,
          game_id: entry.gameId,
          played_at: entry.playedAt,
          variant: entry.variant,
          player_count: entry.playerCount,
          player_id: entry.playerId,
          position: entry.position,
          dilemmas: JSON.stringify(entry.dilemmas),
        })),
      )
      .onConflict((conflict) => conflict.columns(['identity', 'game_id']).doNothing())
      .returning('game_id')
      .execute();
    const added = new Set(kept.map(({ game_id }) => game_id));
    const ranking = entries
      .filter(({ gameId }) => added.has(gameId))
      .flatMap((entry) =>
        entry.ranking.map((ranked, rank) => ({
          identity,
          game_id: entry.gameId,
          player_id: ranked.playerId,
          rank,
          position: ranked.position,
          nickname: ranked.nickname,
          avatar_face: ranked.avatar.face,
          avatar_hair: ranked.avatar.hair,
          avatar_color: ranked.avatar.color,
        })),
      );
    if (ranking.length > 0) await db.insertInto('history_ranking').values(ranking).execute();
  }

  async entriesOf(identity: string): Promise<HistoryEntry[]> {
    const db = this.#reader();
    const entries = await db
      .selectFrom('history_entries')
      .selectAll()
      .where('identity', '=', identity)
      .orderBy('played_at', 'desc')
      .orderBy('game_id')
      .execute();
    if (entries.length === 0) return [];
    const ranking = await db
      .selectFrom('history_ranking')
      .selectAll()
      .where('identity', '=', identity)
      .orderBy('rank')
      .execute();
    return entries.map((entry) => ({
      gameId: entry.game_id,
      playedAt: entry.played_at,
      variant: entry.variant,
      playerCount: entry.player_count,
      playerId: entry.player_id,
      position: entry.position,
      ranking: ranking
        .filter(({ game_id }) => game_id === entry.game_id)
        .map((ranked) => ({
          playerId: ranked.player_id,
          nickname: ranked.nickname,
          avatar: {
            face: ranked.avatar_face,
            hair: ranked.avatar_hair,
            color: ranked.avatar_color,
          },
          position: ranked.position,
        })),
      dilemmas: entry.dilemmas,
    }));
  }

  async recordPlayers(
    players: readonly { readonly identity: string; readonly playerId: string }[],
  ): Promise<void> {
    if (players.length === 0) return;
    await this.#reader()
      .insertInto('history_players')
      .values(players.map(({ identity, playerId }) => ({ player_id: playerId, identity })))
      .onConflict((conflict) => conflict.column('player_id').doNothing())
      .execute();
  }

  async forgottenAmong(playerIds: readonly string[]): Promise<string[]> {
    if (playerIds.length === 0) return [];
    const rows = await this.#reader()
      .selectFrom('history_forgotten_players')
      .select('player_id')
      .where('player_id', 'in', [...playerIds])
      .execute();
    const forgotten = new Set(rows.map(({ player_id }) => player_id));
    return playerIds.filter((playerId) => forgotten.has(playerId));
  }

  async forget(identity: string, playerIds: readonly string[]): Promise<void> {
    const db = this.#reader();
    const recorded = await db
      .deleteFrom('history_players')
      .where('identity', '=', identity)
      .returning('player_id')
      .execute();
    const forgotten = [...new Set([...playerIds, ...recorded.map(({ player_id }) => player_id)])];
    await db.deleteFrom('history_entries').where('identity', '=', identity).execute();
    if (forgotten.length === 0) return;
    await db
      .insertInto('history_forgotten_players')
      .values(forgotten.map((playerId) => ({ player_id: playerId })))
      .onConflict((conflict) => conflict.column('player_id').doNothing())
      .execute();
    await db
      .updateTable('history_ranking')
      .set({ nickname: null })
      .where('player_id', 'in', forgotten)
      .execute();
  }

  async moveAllOf(from: string, into: string): Promise<void> {
    await this.keep(into, await this.entriesOf(from));
    const db = this.#reader();
    await db.deleteFrom('history_entries').where('identity', '=', from).execute();
    await db
      .updateTable('history_players')
      .set({ identity: into })
      .where('identity', '=', from)
      .execute();
  }

  /** The transaction of the command, if any: a job has a single connection, which it holds. */
  #reader(): Kysely<GameTables> {
    return currentTransaction<GameTables>() ?? this.#db;
  }
}
