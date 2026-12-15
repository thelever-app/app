import { describe, expect, it } from 'vitest';
import { InMemoryDailyReminderRepository } from '../../../adapters/in-memory/in-memory-daily-reminder-repository.ts';
import { InMemoryDailyVoteRepository } from '../../../adapters/in-memory/in-memory-daily-vote-repository.ts';
import { InMemoryWorldNicknameRepository } from '../../../adapters/in-memory/in-memory-world-nickname-repository.ts';
import { InMemoryWorldPointsRepository } from '../../../adapters/in-memory/in-memory-world-points-repository.ts';
import { InMemoryWorldResultRepository } from '../../../adapters/in-memory/in-memory-world-result-repository.ts';
import type { DailyVote } from '../../ports/daily-vote-repository.port.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';

function voteOf(identity: string, dilemmaId: string, position: number): DailyVote {
  return {
    identity,
    day: '2026-12-10',
    ambience: 'classic',
    dilemmaId,
    version: 1,
    position,
    worldPrediction: null,
    worldSeen: false,
    keptUntil: new Date('2026-12-12T12:00:00Z'),
  };
}

function setUp() {
  const dailyVotes = new InMemoryDailyVoteRepository();
  const worldResults = new InMemoryWorldResultRepository();
  return {
    dailyVotes,
    worldResults,
    merge: new MergeIdentityUseCase(
      worldResults,
      dailyVotes,
      new InMemoryDailyReminderRepository(),
      new InMemoryWorldPointsRepository(),
      new InMemoryWorldNicknameRepository(),
    ),
  };
}

describe('MergeIdentityUseCase', () => {
  it('should give the account the daily votes of the device, and keep its own on the same dilemma', async () => {
    // Arrange
    const { merge, dailyVotes } = setUp();
    await dailyVotes.save(voteOf('uid-account', 'TestBothVoted', 0));
    await dailyVotes.save(voteOf('uid-phone', 'TestBothVoted', 1));
    await dailyVotes.save(voteOf('uid-phone', 'TestOnlyThePhoneVoted', 1));

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await dailyVotes.findOf('uid-account')).toEqual([
      voteOf('uid-account', 'TestBothVoted', 0),
      voteOf('uid-account', 'TestOnlyThePhoneVoted', 1),
    ]);
    expect(await dailyVotes.findOf('uid-phone')).toEqual([]);
  });

  it('should give the account the marks of what the device voted alone, without counting it again', async () => {
    // Arrange
    const { merge, worldResults } = setUp();
    await worldResults.countVote('uid-account', {
      dilemmaId: 'TestBothVoted',
      version: 1,
      position: 0,
    });
    await worldResults.countVote('uid-phone', {
      dilemmaId: 'TestBothVoted',
      version: 1,
      position: 1,
    });
    await worldResults.countVote('uid-phone', {
      dilemmaId: 'TestOnlyThePhone',
      version: 1,
      position: 0,
    });

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await worldResults.receiptsOf('uid-account')).toEqual([
      { dilemmaId: 'TestBothVoted', version: 1 },
      { dilemmaId: 'TestOnlyThePhone', version: 1 },
    ]);
    expect(await worldResults.receiptsOf('uid-phone')).toEqual([]);
    expect(await worldResults.answersOf('TestBothVoted', 1)).toBe(2);
  });
});
