import { describe, expect, it } from 'vitest';
import { InvalidWorldCountError } from '../../errors/invalid-world-count.error.ts';
import { WorldPrediction } from '../../vos/world-prediction.vo.ts';
import { WorldResult } from '../../vos/world-result.vo.ts';

describe('WorldResult', () => {
  describe('constructor', () => {
    it('should reject a count that is not a whole number of answers', () => {
      // Act & Assert
      expect(() => new WorldResult([3, -1])).toThrow(InvalidWorldCountError);
      expect(() => new WorldResult([3, 1.5])).toThrow(InvalidWorldCountError);
    });
  });

  describe('answers', () => {
    it('should add up the answers to every option', () => {
      // Act
      const result = new WorldResult([12, 7, 1]);

      // Assert
      expect(result.answers).toBe(20);
    });
  });

  describe('isShown', () => {
    it('should show the result from 20 answers on, and not below', () => {
      // Act & Assert
      expect(new WorldResult([12, 7]).isShown).toBe(false);
      expect(new WorldResult([12, 8]).isShown).toBe(true);
    });
  });

  describe('percentages', () => {
    it('should give each option its share in whole percentages that add up to 100', () => {
      // Act
      const percentages = new WorldResult([1, 1, 1]).percentages();

      // Assert: 33.3 each, and the point left goes to the first of the largest remainders.
      expect(percentages).toEqual([34, 33, 33]);
    });

    it('should round each share to its nearest whole percentage when they add up to 100', () => {
      // Act
      const percentages = new WorldResult([81, 19]).percentages();

      // Assert
      expect(percentages).toEqual([81, 19]);
    });

    it('should give the points left to the largest remainders', () => {
      // Act: 14.6, 28.1, 57.3
      const percentages = new WorldResult([146, 281, 573]).percentages();

      // Assert
      expect(percentages).toEqual([15, 28, 57]);
    });

    it('should give no option a share while there are no answers', () => {
      // Act
      const percentages = new WorldResult([0, 0]).percentages();

      // Assert
      expect(percentages).toEqual([0, 0]);
    });
  });

  describe('pointsOf', () => {
    it('should score a prediction of the world as in an anonymous room, 100 when it is right', () => {
      // Arrange: 81 % and 19 %
      const result = new WorldResult([81, 19]);

      // Act & Assert: 100 × (1 − ½ (|70 − 81| + |30 − 19|))
      expect(result.pointsOf(new WorldPrediction([70, 30]))).toBe(89);
      expect(result.pointsOf(new WorldPrediction([80, 20]))).toBe(99);
      expect(result.pointsOf(new WorldPrediction([0, 100]))).toBe(19);
    });

    it('should reject a prediction of another number of options', () => {
      // Act & Assert
      expect(() => new WorldResult([1, 1, 1]).pointsOf(new WorldPrediction([50, 50]))).toThrow(
        RangeError,
      );
    });
  });
});
