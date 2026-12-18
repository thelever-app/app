import type { GameRepository } from '../../application/ports/game-repository.port.ts';
import { Game, type GameSnapshot } from '../../domain/entities/game.ts';
import { InMemoryDilemmaPlays } from './in-memory-dilemma-plays.ts';

/**
 * Stores snapshots, not the games themselves, so changes that were not saved are lost like in a
 * database. Keeps what they played of each dilemma apart, in plays that outlive the room.
 */
export class InMemoryGameRepository implements GameRepository {
  readonly #snapshots = new Map<string, GameSnapshot>();
  readonly #plays: InMemoryDilemmaPlays;

  constructor(plays = new InMemoryDilemmaPlays()) {
    this.#plays = plays;
  }

  async save(game: Game): Promise<void> {
    this.#snapshots.set(game.id, game.toSnapshot());
    this.#plays.keep(game.id, game.dilemmaPlays);
  }

  async findById(id: string): Promise<Game | undefined> {
    const snapshot = this.#snapshots.get(id);
    return snapshot && Game.restore(snapshot);
  }

  async idsOfRoom(roomId: string): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .filter((snapshot) => snapshot.roomId === roomId)
      .map(({ id }) => id);
  }

  async idsPlaying(dilemmaIds: readonly string[]): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .filter((snapshot) =>
        snapshot.dilemmas.some(({ dilemmaId }) => dilemmaIds.includes(dilemmaId)),
      )
      .map(({ id }) => id);
  }

  async deleteOfRoom(roomId: string): Promise<void> {
    for (const [id, snapshot] of this.#snapshots) {
      if (snapshot.roomId === roomId) this.#snapshots.delete(id);
    }
  }
}
