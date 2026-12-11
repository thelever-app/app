import type { HistoryEntry } from '../../application/history-entry.ts';
import type { HistoryRepository } from '../../application/ports/history-repository.port.ts';

/** Keeps the history of each account and who each identity was, for tests and the simulated room. */
export class InMemoryHistoryRepository implements HistoryRepository {
  readonly #entries = new Map<string, HistoryEntry[]>();
  readonly #players = new Map<string, string>();
  readonly #forgotten = new Set<string>();

  async keep(identity: string, entries: readonly HistoryEntry[]): Promise<void> {
    const kept = this.#entries.get(identity) ?? [];
    for (const entry of entries) {
      if (!kept.some(({ gameId }) => gameId === entry.gameId)) kept.push(copyOf(entry));
    }
    this.#entries.set(identity, kept);
  }

  async entriesOf(identity: string): Promise<HistoryEntry[]> {
    return (this.#entries.get(identity) ?? [])
      .map(copyOf)
      .sort((a, b) => b.playedAt.getTime() - a.playedAt.getTime());
  }

  async recordPlayers(
    players: readonly { readonly identity: string; readonly playerId: string }[],
  ): Promise<void> {
    for (const { identity, playerId } of players) this.#players.set(playerId, identity);
  }

  async forgottenAmong(playerIds: readonly string[]): Promise<string[]> {
    return playerIds.filter((playerId) => this.#forgotten.has(playerId));
  }

  async forget(identity: string, playerIds: readonly string[]): Promise<void> {
    const forgotten = new Set(playerIds);
    for (const [playerId, owner] of this.#players) {
      if (owner !== identity) continue;
      forgotten.add(playerId);
      this.#players.delete(playerId);
    }
    this.#entries.delete(identity);
    for (const playerId of forgotten) this.#forgotten.add(playerId);
    for (const [owner, entries] of this.#entries) {
      this.#entries.set(
        owner,
        entries.map((entry) => ({
          ...entry,
          ranking: entry.ranking.map((ranked) =>
            forgotten.has(ranked.playerId) ? { ...ranked, nickname: null } : ranked,
          ),
        })),
      );
    }
  }

  async moveAllOf(from: string, into: string): Promise<void> {
    await this.keep(into, this.#entries.get(from) ?? []);
    this.#entries.delete(from);
    for (const [playerId, owner] of this.#players) {
      if (owner === from) this.#players.set(playerId, into);
    }
  }
}

/** A copy that shares nothing with the one kept. */
function copyOf(entry: HistoryEntry): HistoryEntry {
  return {
    ...(JSON.parse(JSON.stringify(entry)) as HistoryEntry),
    playedAt: new Date(entry.playedAt),
  };
}
