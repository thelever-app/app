import { describe, expect, it } from 'vitest';
import { InvalidRatingCountError } from '../../errors/invalid-rating-count.error.ts';
import { CATALOG_LIKE_WEIGHT, GAME_LIKE_WEIGHT, Rating } from '../../vos/rating.vo.ts';

describe('Rating', () => {
  describe('of', () => {
    it('should be 0 for a dilemma nobody has played', () => {
      // Act
      const rating = Rating.of({ gameLikes: 0, catalogLikes: 3, players: 0 });

      // Assert
      expect(rating.value).toBe(0);
    });

    it.each([1, 5, 11, 30])(
      'should be exactly 0 for one %i players played and nobody liked',
      (players) => {
        // Act
        const rating = Rating.of({ gameLikes: 0, catalogLikes: 0, players });

        // Assert
        expect(rating.value).toBe(0);
      },
    );

    it('should be the lower bound of Wilson at 95 % of the share of weighted likes among the players', () => {
      // Act: 10 likes after playing and 10 from the catalog weigh 15 among 30 players, a half.
      const rating = Rating.of({ gameLikes: 10, catalogLikes: 10, players: 30 });

      // Assert
      expect(rating.value).toBeCloseTo(0.3315, 4);
    });

    it('should weigh a like from the catalog less than one after playing', () => {
      // Act
      const fromTheCatalog = Rating.of({ gameLikes: 0, catalogLikes: 10, players: 20 });
      const afterPlaying = Rating.of({ gameLikes: 10, catalogLikes: 0, players: 20 });

      // Assert
      expect(GAME_LIKE_WEIGHT).toBe(1);
      expect(CATALOG_LIKE_WEIGHT).toBe(0.5);
      expect(fromTheCatalog.value).toBeLessThan(afterPlaying.value);
    });

    it('should take a share of at most 1 when likes from the catalog outnumber the players', () => {
      // Act
      const outnumbered = Rating.of({ gameLikes: 1, catalogLikes: 6, players: 2 });
      const everyone = Rating.of({ gameLikes: 2, catalogLikes: 0, players: 2 });

      // Assert
      expect(outnumbered.value).toBe(everyone.value);
    });

    it('should reject a count that is not a whole number from 0 on', () => {
      // Act & Assert
      expect(() => Rating.of({ gameLikes: -1, catalogLikes: 0, players: 3 })).toThrow(
        InvalidRatingCountError,
      );
      expect(() => Rating.of({ gameLikes: 0, catalogLikes: 1.5, players: 3 })).toThrow(
        InvalidRatingCountError,
      );
      expect(() => Rating.of({ gameLikes: 0, catalogLikes: 0, players: Number.NaN })).toThrow(
        InvalidRatingCountError,
      );
    });
  });
});
