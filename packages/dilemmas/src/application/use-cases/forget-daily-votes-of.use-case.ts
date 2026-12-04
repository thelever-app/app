import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';

/**
 * Forgets the votes of the day of an identity that withdraws the game consent: only their count
 * stays in the world result, and the receipt that it already voted, as when they end.
 */
export class ForgetDailyVotesOfUseCase {
  readonly #votes: DailyVoteRepository;

  constructor(votes: DailyVoteRepository) {
    this.#votes = votes;
  }

  async execute(identity: string): Promise<void> {
    await this.#votes.forgetOf(identity);
  }
}

/** Forgets the votes of the day of an identity. */
export type ForgetDailyVotesOf = Pick<ForgetDailyVotesOfUseCase, 'execute'>;
