import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

/**
 * What Dilemmas keeps of a player: the marks of the dilemmas they voted alone, never the option,
 * and their votes to the daily dilemmas while they are kept.
 */
export interface DilemmasData {
  readonly votedAlone: readonly { readonly dilemmaId: string; readonly version: number }[];
  readonly dailyVotes: readonly {
    readonly day: string;
    readonly ambience: string;
    readonly dilemmaId: string;
    readonly version: number;
    /** The position of the option voted, from 0. */
    readonly position: number;
    /** The share predicted for each option, by its position; null for a vote given in a league. */
    readonly worldPrediction: readonly number[] | null;
  }[];
}

export interface ExportDilemmasData {
  execute(identity: string): Promise<DilemmasData | undefined>;
}

export class ExportDilemmasDataUseCase implements ExportDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;

  constructor(worldResults: WorldResultRepository, dailyVotes: DailyVoteRepository) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
  }

  async execute(identity: string): Promise<DilemmasData | undefined> {
    const votedAlone = await this.#worldResults.receiptsOf(identity);
    const dailyVotes = (await this.#dailyVotes.findOf(identity)).map(
      ({ day, ambience, dilemmaId, version, position, worldPrediction }) => ({
        day,
        ambience,
        dilemmaId,
        version,
        position,
        worldPrediction,
      }),
    );
    return votedAlone.length === 0 && dailyVotes.length === 0
      ? undefined
      : { votedAlone, dailyVotes };
  }
}

/**
 * Deleting the data of a player forgets which dilemmas they voted alone and their votes to the
 * daily dilemmas; the world result keeps the answers.
 */
export interface EraseDilemmasData {
  execute(identity: string): Promise<void>;
}

export class EraseDilemmasDataUseCase implements EraseDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;

  constructor(worldResults: WorldResultRepository, dailyVotes: DailyVoteRepository) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
  }

  async execute(identity: string): Promise<void> {
    await this.#worldResults.forgetReceiptsOf(identity);
    await this.#dailyVotes.forgetOf(identity);
  }
}
