import type { HistoryRepository } from '../ports/history-repository.port.ts';

/**
 * Of the players of the history a device keeps, those whose identity was forgotten, which it shows
 * without a nickname: ids that tell no one, so anyone may ask.
 */
export class ForgottenPlayersUseCase {
  readonly #history: HistoryRepository;

  constructor(history: HistoryRepository) {
    this.#history = history;
  }

  async execute(playerIds: readonly string[]): Promise<string[]> {
    return this.#history.forgottenAmong(playerIds);
  }
}
