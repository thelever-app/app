import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';

/**
 * The position of the option an identity voted in a daily dilemma, if it did and it is kept, in
 * any version of it: the positions stay from one version to the next.
 */
export class FindDailyVoteUseCase {
  readonly #votes: DailyVoteRepository;

  constructor(votes: DailyVoteRepository) {
    this.#votes = votes;
  }

  async execute({
    identity,
    dilemmaId,
    version,
  }: {
    readonly identity: string;
    readonly dilemmaId: string;
    readonly version: number;
  }): Promise<{ readonly position: number } | null> {
    const votes = await this.#votes.findOf(identity);
    const vote =
      votes.find((given) => given.dilemmaId === dilemmaId && given.version === version) ??
      votes.find((given) => given.dilemmaId === dilemmaId);
    return vote ? { position: vote.position } : null;
  }
}

/** The vote of the day an identity gave to a daily dilemma, if any. */
export type FindDailyVote = Pick<FindDailyVoteUseCase, 'execute'>;
