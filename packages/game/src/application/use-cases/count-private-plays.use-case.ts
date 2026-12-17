import type {
  PlayedVersion,
  PrivatePlayCounts,
  PrivatePlayQueries,
} from '../ports/private-play-queries.port.ts';

/** How another context learns how the games of the rooms played a private dilemma. */
export interface CountPrivatePlays {
  execute(current: readonly PlayedVersion[]): Promise<PrivatePlayCounts>;
}

/**
 * How the games played a private dilemma and its translations: games and votes of every version,
 * the reactions, and the option of each vote to the version given of each one.
 */
export class CountPrivatePlaysUseCase implements CountPrivatePlays {
  readonly #queries: PrivatePlayQueries;

  constructor(queries: PrivatePlayQueries) {
    this.#queries = queries;
  }

  async execute(current: readonly PlayedVersion[]): Promise<PrivatePlayCounts> {
    return this.#queries.countsOf(current);
  }
}
