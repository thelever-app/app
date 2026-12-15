import { describe, expect, it } from 'vitest';
import { InMemoryDailyVoteRepository } from '../in-memory-daily-vote-repository.ts';

describe('InMemoryDailyVoteRepository', () => {
  const vote = {
    identity: 'TestIdentity',
    day: '2026-12-10',
    ambience: 'classic' as const,
    dilemmaId: 'TestClassic',
    version: 2,
    position: 1,
    worldPrediction: null,
    worldSeen: false,
    keptUntil: new Date('2026-12-12T12:00:00.000Z'),
  };

  it('should not lose the prediction nor the mark of the world result seen to a copy read before them', async () => {
    // Arrange
    const votes = new InMemoryDailyVoteRepository();
    await votes.save(vote);
    await votes.save({ ...vote, worldPrediction: [40, 60] });

    // Act
    await votes.save({ ...vote, worldSeen: true });

    // Assert
    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toEqual({
      ...vote,
      worldPrediction: [40, 60],
      worldSeen: true,
    });
  });

  it('should take as it comes a new vote to the same version on another day', async () => {
    // Arrange
    const votes = new InMemoryDailyVoteRepository();
    await votes.save({ ...vote, worldPrediction: [40, 60], worldSeen: true });
    const again = { ...vote, day: '2026-12-17' };

    // Act
    await votes.save(again);

    // Assert
    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toEqual(again);
  });
});
