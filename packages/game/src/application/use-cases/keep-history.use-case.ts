import type { HistoryEntry } from '../history-entry.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';

/**
 * The account keeps the games of the history of its device, each once: those the device had on
 * registering or signing in, and each one it gets when a game ends. Whoever was forgotten stays
 * without a nickname.
 */
export class KeepHistoryUseCase {
  readonly #history: HistoryRepository;

  constructor(history: HistoryRepository) {
    this.#history = history;
  }

  async execute({
    identity,
    entries,
  }: {
    identity: string;
    entries: readonly HistoryEntry[];
  }): Promise<void> {
    const forgotten = new Set(
      await this.#history.forgottenAmong(
        entries.flatMap(({ ranking }) => ranking.map(({ playerId }) => playerId)),
      ),
    );
    await this.#history.keep(
      identity,
      entries.map((entry) => ({
        ...entry,
        ranking: entry.ranking.map((ranked) =>
          forgotten.has(ranked.playerId) ? { ...ranked, nickname: null } : ranked,
        ),
      })),
    );
  }
}
