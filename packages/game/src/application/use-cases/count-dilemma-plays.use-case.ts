import type {
  PlayedVersion,
  DilemmaPlayCounts,
  DilemmaPlayQueries,
} from '../ports/dilemma-play-queries.port.ts';

/** How another context learns how the games of the rooms played a private dilemma. */
export interface CountDilemmaPlays {
  execute(current: readonly PlayedVersion[]): Promise<DilemmaPlayCounts>;
}

/**
 * How the games played a private dilemma and its translations: games and votes of every version,
 * the reactions, and the option of each vote to the version given of each one.
 */
export class CountDilemmaPlaysUseCase implements CountDilemmaPlays {
  readonly #queries: DilemmaPlayQueries;

  constructor(queries: DilemmaPlayQueries) {
    this.#queries = queries;
  }

  async execute(current: readonly PlayedVersion[]): Promise<DilemmaPlayCounts> {
    return this.#queries.countsOf(current);
  }
}
