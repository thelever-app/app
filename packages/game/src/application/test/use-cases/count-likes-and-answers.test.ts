import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemoryDilemmaPlays } from '../../../adapters/in-memory/in-memory-dilemma-plays.ts';
import { SEAL_BEFORE_FIRST_ACCESS } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { CountLikesAndAnswersUseCase } from '../../use-cases/count-likes-and-answers.use-case.ts';

const AT = new Date('2026-12-18T10:00:00Z');

describe('CountLikesAndAnswersUseCase', () => {
  it('should give each dilemma asked its likes, by where they were given, and the answers of the games', async () => {
    // Arrange
    const likes = new InMemoryDilemmaLikes();
    const plays = new InMemoryDilemmaPlays();
    const like = { seal: SEAL_BEFORE_FIRST_ACCESS, at: AT, version: 1 };
    await likes.like({ ...like, identity: 'TestAnaIdentity', dilemmaId: 'TestDilemma1' });
    await likes.like({ ...like, identity: 'TestLuisIdentity', dilemmaId: 'TestDilemma1' });
    await likes.likeFromCatalog({
      ...like,
      identity: 'TestMartaIdentity',
      dilemmaId: 'TestDilemma1',
    });
    await likes.likeFromCatalog({
      ...like,
      identity: 'TestAnaIdentity',
      dilemmaId: 'TestDilemma2',
    });
    await likes.like({ ...like, identity: 'TestAnaIdentity', dilemmaId: 'TestDilemma4' });
    plays.keep('TestGame1', [
      { dilemmaId: 'TestDilemma1', version: 1, positions: [0, 1, 1], reactions: [] },
      { dilemmaId: 'TestDilemma3', version: 2, positions: [0], reactions: ['😮'] },
    ]);
    plays.keep('TestGame2', [
      { dilemmaId: 'TestDilemma1', version: 2, positions: [1], reactions: [] },
    ]);
    const countLikesAndAnswers = new CountLikesAndAnswersUseCase(likes, plays);

    // Act
    const counts = await countLikesAndAnswers.execute([
      { dilemmaId: 'TestDilemma1' },
      { dilemmaId: 'TestDilemma2' },
      { dilemmaId: 'TestDilemma3' },
      { dilemmaId: 'TestDilemma5' },
    ]);

    // Assert
    expect(counts).toEqual([
      { dilemmaId: 'TestDilemma1', gameLikes: 2, catalogLikes: 1, answers: 4 },
      { dilemmaId: 'TestDilemma2', gameLikes: 0, catalogLikes: 1, answers: 0 },
      { dilemmaId: 'TestDilemma3', gameLikes: 0, catalogLikes: 0, answers: 1 },
      { dilemmaId: 'TestDilemma5', gameLikes: 0, catalogLikes: 0, answers: 0 },
    ]);
  });

  it('should count only the version given of a dilemma', async () => {
    // Arrange
    const likes = new InMemoryDilemmaLikes();
    const plays = new InMemoryDilemmaPlays();
    const like = { dilemmaId: 'TestDilemma', seal: SEAL_BEFORE_FIRST_ACCESS, at: AT };
    await likes.like({ ...like, identity: 'TestAnaIdentity', version: 1 });
    await likes.like({ ...like, identity: 'TestLuisIdentity', version: 2 });
    plays.keep('TestGame1', [
      { dilemmaId: 'TestDilemma', version: 1, positions: [0, 1, 1], reactions: [] },
    ]);
    plays.keep('TestGame2', [
      { dilemmaId: 'TestDilemma', version: 2, positions: [1, 0], reactions: [] },
    ]);
    const countLikesAndAnswers = new CountLikesAndAnswersUseCase(likes, plays);

    // Act
    const counts = await countLikesAndAnswers.execute([{ dilemmaId: 'TestDilemma', version: 2 }]);

    // Assert
    expect(counts).toEqual([
      { dilemmaId: 'TestDilemma', gameLikes: 1, catalogLikes: 0, answers: 2 },
    ]);
  });
});
