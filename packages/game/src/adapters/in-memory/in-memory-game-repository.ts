import type { GameRepository } from '../../application/ports/game-repository.port.ts';
import type {
  PlayedVersion,
  PrivatePlayCounts,
  PrivatePlayQueries,
} from '../../application/ports/private-play-queries.port.ts';
import { Game, type GameSnapshot, type PrivatePlay } from '../../domain/entities/game.ts';

/**
 * Stores snapshots, not the games themselves, so changes that were not saved are lost like in a
 * database. Keeps the plays of the private dilemmas apart, which outlive the room, and answers
 * their counts.
 */
export class InMemoryGameRepository implements GameRepository, PrivatePlayQueries {
  readonly #snapshots = new Map<string, GameSnapshot>();
  /** By game and dilemma, in the order they were first kept. */
  readonly #plays = new Map<string, PrivatePlay>();

  async save(game: Game): Promise<void> {
    this.#snapshots.set(game.id, game.toSnapshot());
    for (const play of game.privatePlays) {
      this.#plays.set(JSON.stringify([game.id, play.dilemmaId]), play);
    }
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<PrivatePlayCounts> {
    const ids = new Set(current.map(({ dilemmaId }) => dilemmaId));
    const plays = [...this.#plays].filter(([, play]) => ids.has(play.dilemmaId));
    const reactions = new Map<string, number>();
    for (const [, play] of plays) {
      for (const emoji of play.reactions) reactions.set(emoji, (reactions.get(emoji) ?? 0) + 1);
    }
    return {
      games: new Set(plays.map(([key]) => (JSON.parse(key) as string[])[0])).size,
      answers: plays.reduce((sum, [, play]) => sum + play.positions.length, 0),
      reactions: [...reactions].map(([reaction, count]) => ({ reaction, count })),
      currentAnswers: plays
        .filter(([, play]) =>
          current.some(
            ({ dilemmaId, version }) => play.dilemmaId === dilemmaId && play.version === version,
          ),
        )
        .flatMap(([, play]) => play.positions),
    };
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
