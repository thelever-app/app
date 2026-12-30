import type { Logger } from '@thelever-app/db';
import type { VoteAlone } from '@thelever-app/research/published';
import { describe, expect, it } from 'vitest';
import { contributingVotes, type GivenVote } from '../../research/contribute-vote.ts';

const VOTE: GivenVote = {
  identity: 'ana',
  dilemmaId: 'test-dilemma',
  version: 2,
  position: 1,
  language: 'es',
  votedFrom: 'daily',
  worldPrediction: [60, 40],
};

function loggerKeeping(errors: unknown[]): Logger {
  return {
    info: () => {},
    error: (_message: string, error: unknown) => errors.push(error),
  } as unknown as Logger;
}

describe('contributingVotes', () => {
  it('should take the vote to the gate in a command of its own', async () => {
    // Arrange
    const votes: VoteAlone[] = [];
    let commands = 0;
    const contribute = contributingVotes(
      { execute: async (vote) => void votes.push(vote) },
      (command) => {
        commands += 1;
        return command();
      },
      loggerKeeping([]),
    );

    // Act
    await contribute(VOTE);

    // Assert
    expect(commands).toBe(1);
    expect(votes).toEqual([
      {
        identity: 'ana',
        dilemma: { id: 'test-dilemma', version: 2 },
        option: 1,
        language: 'es',
        votedFrom: 'daily',
        worldPrediction: [
          { option: 0, percentage: 60 },
          { option: 1, percentage: 40 },
        ],
      },
    ]);
  });

  it('should leave the vote done when the gate fails, and tell the log', async () => {
    // Arrange
    const errors: unknown[] = [];
    const down = new Error('the dataset is down');
    const contribute = contributingVotes(
      { execute: () => Promise.reject(down) },
      (command) => command(),
      loggerKeeping(errors),
    );

    // Act
    await contribute({ ...VOTE, worldPrediction: null });

    // Assert
    expect(errors).toEqual([down]);
  });
});
