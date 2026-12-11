import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: the account keeps the daily votes and the marks of the votes
 * alone of the device. Where both voted the same dilemma, the vote of the account stays; that of
 * the device was already counted in the world result, and stays counted.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;

  constructor(worldResults: WorldResultRepository, dailyVotes: DailyVoteRepository) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    for (const vote of await this.#dailyVotes.findOf(from)) {
      const own = await this.#dailyVotes.find(into, vote.dilemmaId, vote.version);
      if (!own) await this.#dailyVotes.save({ ...vote, identity: into });
    }
    await this.#dailyVotes.forgetOf(from);
    await this.#worldResults.moveReceipts(from, into);
  }
}
