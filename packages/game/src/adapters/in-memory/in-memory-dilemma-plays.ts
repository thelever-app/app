import type {
  DilemmaAnswers,
  DilemmaPlayCounts,
  DilemmaPlayQueries,
  PlayedVersion,
} from '../../application/ports/dilemma-play-queries.port.ts';
import type { DilemmaPlay } from '../../domain/entities/game.ts';

/**
 * What the games of the rooms and the sent games played of each dilemma, which outlives them, for
 * tests and the simulated room: their repositories keep it here, and it answers the counts.
 */
export class InMemoryDilemmaPlays implements DilemmaPlayQueries {
  /** By game and dilemma, in the order they were first kept. */
  readonly #plays = new Map<string, DilemmaPlay & { readonly gameId: string }>();

  /** What a game played of each dilemma it revealed, replacing what it had played before. */
  keep(gameId: string, plays: readonly DilemmaPlay[]): void {
    for (const play of plays) {
      this.#plays.set(JSON.stringify([gameId, play.dilemmaId]), { ...play, gameId });
    }
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<DilemmaPlayCounts> {
    const ids = new Set(current.map(({ dilemmaId }) => dilemmaId));
    const plays = [...this.#plays.values()].filter((play) => ids.has(play.dilemmaId));
    const reactions = new Map<string, number>();
    for (const play of plays) {
      for (const emoji of play.reactions) reactions.set(emoji, (reactions.get(emoji) ?? 0) + 1);
    }
    return {
      games: new Set(plays.map(({ gameId }) => gameId)).size,
      answers: plays.reduce((sum, play) => sum + play.positions.length, 0),
      reactions: [...reactions].map(([reaction, count]) => ({ reaction, count })),
      currentAnswers: plays
        .filter((play) =>
          current.some(
            ({ dilemmaId, version }) => play.dilemmaId === dilemmaId && play.version === version,
          ),
        )
        .flatMap((play) => play.positions),
    };
  }

  async answersOf(dilemmaIds: readonly string[]): Promise<readonly DilemmaAnswers[]> {
    const answers = new Map<string, number>();
    for (const play of this.#plays.values()) {
      if (!dilemmaIds.includes(play.dilemmaId) || play.positions.length === 0) continue;
      answers.set(play.dilemmaId, (answers.get(play.dilemmaId) ?? 0) + play.positions.length);
    }
    return [...answers].map(([dilemmaId, count]) => ({ dilemmaId, answers: count }));
  }
}
