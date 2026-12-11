import type { HistoryEntry } from '../history-entry.ts';

/**
 * The history kept in the accounts (glossary, «Historial»), and who each identity was in the games
 * whose room is gone, so that whoever deletes their data stays as nobody in the history of the
 * others, also in the one each device keeps.
 */
export interface HistoryRepository {
  /** Keeps the entries in the history of that identity, each game once: the first one stays. */
  keep(identity: string, entries: readonly HistoryEntry[]): Promise<void>;
  /** The history of that identity, the latest game first. */
  entriesOf(identity: string): Promise<HistoryEntry[]>;
  /** Who each identity was in a game whose room goes. */
  recordPlayers(
    players: readonly { readonly identity: string; readonly playerId: string }[],
  ): Promise<void>;
  /** Of those players, the ones whose identity was forgotten. */
  forgottenAmong(playerIds: readonly string[]): Promise<string[]>;
  /**
   * Forgets that identity: its history and who it was go, and each player it was, those given too,
   * stays without a nickname in the history of every account and among the forgotten.
   */
  forget(identity: string, playerIds: readonly string[]): Promise<void>;
  /** Gives `into` the history of `from`, each game once, and who `from` was in each game. */
  moveAllOf(from: string, into: string): Promise<void>;
}
