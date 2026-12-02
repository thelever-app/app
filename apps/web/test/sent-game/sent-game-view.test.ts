import { describe, expect, it } from 'vitest';
import { isAnonymous } from '../../src/components/players.ts';
import {
  sentPlayOf,
  sentRevealOf,
  type ClaimedSentGame,
} from '../../src/sent-game/sent-game-view.ts';
import { aSentGame, asLuis, closedAsLuis } from '../support/sent-game.ts';

describe('sentPlayOf', () => {
  it('should show the members as the players of the game, all there, at the dilemma on screen', () => {
    // Act
    const play = sentPlayOf(asLuis() as ClaimedSentGame, 1);

    // Assert
    expect(play).toMatchObject({
      type: 'sent-game',
      playerId: 'test-luis',
      round: { position: 1 },
    });
    expect(
      play.players.map(({ playerId, connected, left }) => [playerId, connected, left]),
    ).toEqual([
      ['test-ana', true, false],
      ['test-luis', true, false],
      ['test-marta', true, false],
    ]);
    expect(play.playersToPredict).toEqual(['test-ana', 'test-marta']);
  });

  it('should tell nobody who answered in an anonymous game', () => {
    // Arrange
    const game = asLuis(
      aSentGame({ settings: { ...aSentGame().settings, variant: 'anonymous' } }),
    ) as ClaimedSentGame;

    // Act & Assert
    expect(isAnonymous(sentPlayOf(game, 0))).toBe(true);
  });
});

describe('sentRevealOf', () => {
  it('should show the reveal of a room, without reactions', () => {
    // Act
    const reveal = sentRevealOf(closedAsLuis() as ClaimedSentGame, 0);

    // Assert
    expect(reveal).toMatchObject({
      dilemmaId: 'test-dilemma-1',
      dilemmaReactions: [],
      voteReactions: [],
      yourReactions: { dilemma: null, votes: [] },
    });
  });
});
