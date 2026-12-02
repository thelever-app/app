import type { SentGameRepository } from '../../application/ports/sent-game-repository.port.ts';
import { SentGame, type SentGameSnapshot } from '../../domain/entities/sent-game.ts';

/** Stores snapshots, not the sent games themselves, so changes that were not saved are lost like in a database. */
export class InMemorySentGameRepository implements SentGameRepository {
  readonly #snapshots = new Map<string, SentGameSnapshot>();

  async save(game: SentGame): Promise<void> {
    this.#snapshots.set(game.id, game.toSnapshot());
  }

  async findById(id: string): Promise<SentGame | undefined> {
    const snapshot = this.#snapshots.get(id);
    return snapshot && SentGame.restore(snapshot);
  }

  async findIdsWith(identity: string): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .filter(({ members }) => members.some((member) => member.identity === identity))
      .map(({ id }) => id);
  }

  async findIdsDueToClose(at: Date): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .map((snapshot) => SentGame.restore(snapshot))
      .filter((game) => game.closing === null && game.isClosedAt(at))
      .map(({ id }) => id);
  }

  async findIdsDueForDeletion(at: Date): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .map((snapshot) => SentGame.restore(snapshot))
      .filter((game) => game.closing !== null && game.isDueForDeletionAt(at))
      .map(({ id }) => id);
  }

  async delete(id: string): Promise<void> {
    this.#snapshots.delete(id);
  }
}
