import type { Logger } from '@thelever-app/db';
import type { ContributeVoteAlone, VoteAlone } from '@thelever-app/research/published';
import type { RunCommand } from '../rooms/run-command.ts';

/** A vote given alone, as Dilemmas counted it, and where it was given. */
export interface GivenVote {
  readonly identity: string;
  readonly dilemmaId: string;
  readonly version: number;
  readonly position: number;
  readonly language: string;
  readonly votedFrom: VoteAlone['votedFrom'];
  /** The share of the world predicted for each option, by its position, if asked. */
  readonly worldPrediction: readonly number[] | null;
}

export type ContributeVote = (vote: GivenVote) => Promise<void>;

/**
 * Takes a vote just given alone to the consent gate of the research dataset, as a command of its
 * own: when it fails, the dataset loses that vote, and what the player did stays done.
 */
export function contributingVotes(
  contributeVoteAlone: ContributeVoteAlone,
  runCommand: RunCommand,
  logger: Logger,
): ContributeVote {
  return async ({
    identity,
    dilemmaId,
    version,
    position,
    language,
    votedFrom,
    worldPrediction,
  }) => {
    try {
      await runCommand(() =>
        contributeVoteAlone.execute({
          identity,
          dilemma: { id: dilemmaId, version },
          option: position,
          language,
          votedFrom,
          worldPrediction:
            worldPrediction &&
            worldPrediction.map((percentage, option) => ({ option, percentage })),
        }),
      );
    } catch (error) {
      logger.error('a vote given alone did not reach the consent gate', error);
    }
  };
}
