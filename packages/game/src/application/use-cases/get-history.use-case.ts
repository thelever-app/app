import type { HistoryEntry } from '../history-entry.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';

/** How another context reads the history kept in an account. */
export interface GetHistory {
  execute(identity: string): Promise<HistoryEntry[]>;
}

/** The history kept in an account, the latest game first, for the device that signs in to it. */
export class GetHistoryUseCase implements GetHistory {
  readonly #history: HistoryRepository;

  constructor(history: HistoryRepository) {
    this.#history = history;
  }

  async execute(identity: string): Promise<HistoryEntry[]> {
    return this.#history.entriesOf(identity);
  }
}
