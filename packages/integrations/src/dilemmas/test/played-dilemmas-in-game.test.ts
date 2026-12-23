import {
  CountDilemmaPlaysUseCase,
  CountLikesAndAnswersUseCase,
  ExportLikesUseCase,
} from '@thelever-app/game';
import {
  InMemoryDilemmaLikes,
  InMemoryDilemmaPlays,
  SEAL_BEFORE_FIRST_ACCESS,
} from '@thelever-app/game/in-memory';
import { describe, expect, it } from 'vitest';
import { GamePlayedDilemmas } from '../private-dilemmas-in-game.ts';

const AT = new Date('2026-12-18T10:00:00Z');

async function setUp() {
  const likes = new InMemoryDilemmaLikes();
  const plays = new InMemoryDilemmaPlays();
  await likes.like({
    identity: 'TestAnaIdentity',
    dilemmaId: 'TestDilemma1',
    version: 1,
    seal: SEAL_BEFORE_FIRST_ACCESS,
    at: AT,
  });
  await likes.likeFromCatalog({
    identity: 'TestAnaIdentity',
    dilemmaId: 'TestDilemma2',
    version: 1,
    seal: SEAL_BEFORE_FIRST_ACCESS,
    at: new Date(AT.getTime() + 1000),
  });
  plays.keep('TestGameId', [
    { dilemmaId: 'TestDilemma1', version: 1, positions: [0, 1], reactions: [] },
  ]);
  return new GamePlayedDilemmas(
    new CountDilemmaPlaysUseCase(plays),
    new CountLikesAndAnswersUseCase(likes, plays),
    new ExportLikesUseCase(likes),
  );
}

describe('GamePlayedDilemmas', () => {
  it('should give the likes, by where they were given, and the answers of each dilemma asked', async () => {
    // Arrange
    const played = await setUp();

    // Act & Assert
    expect(
      await played.likesAndAnswersOf([
        { dilemmaId: 'TestDilemma1' },
        { dilemmaId: 'TestDilemma2', version: 1 },
      ]),
    ).toEqual([
      { dilemmaId: 'TestDilemma1', gameLikes: 1, catalogLikes: 0, answers: 2 },
      { dilemmaId: 'TestDilemma2', gameLikes: 0, catalogLikes: 1, answers: 0 },
    ]);
  });

  it('should give where a player liked each dilemma, and nothing for one who liked none', async () => {
    // Arrange
    const played = await setUp();

    // Act & Assert
    expect(await played.likesOf('TestAnaIdentity')).toEqual([
      { dilemmaId: 'TestDilemma1', version: 1, givenIn: 'game' },
      { dilemmaId: 'TestDilemma2', version: 1, givenIn: 'catalog' },
    ]);
    expect(await played.likesOf('TestLuisIdentity')).toEqual([]);
  });
});
