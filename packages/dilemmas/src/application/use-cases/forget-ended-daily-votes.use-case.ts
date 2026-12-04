import type { Clock } from '../ports/clock.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';

/**
 * Forgets the votes of the day kept until now, a day after their day ended everywhere: only their
 * count stays in the world result. How many it forgot.
 */
export class ForgetEndedDailyVotesUseCase {
  readonly #votes: DailyVoteRepository;
  readonly #clock: Clock;

  constructor(votes: DailyVoteRepository, clock: Clock) {
    this.#votes = votes;
    this.#clock = clock;
  }

  async execute(): Promise<{ readonly forgotten: number }> {
    return { forgotten: await this.#votes.forgetKeptUntilBefore(this.#clock.now()) };
  }
}
