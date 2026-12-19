import { describe, expect, it } from 'vitest';
import { Feedback } from '../../entities/feedback.ts';
import { CommentTooLongError } from '../../errors/comment-too-long.error.ts';
import { InvalidRatingError } from '../../errors/invalid-rating.error.ts';
import { RatingMissingError } from '../../errors/rating-missing.error.ts';
import { UnknownImprovementError } from '../../errors/unknown-improvement.error.ts';

const GIVEN = {
  id: '00000000-0000-4000-8000-000000000001',
  identity: 'TestIdentity1',
  givenAt: new Date('2026-12-17T20:00:00Z'),
  rating: 4,
  improvements: ['dilemmas', 'other'],
  comment: 'Que se pueda jugar con más gente',
  moment: 'game-end',
  language: 'es',
  ambience: 'classic',
  webVersion: 'abc1234',
} as const;

describe('Feedback', () => {
  it('should keep the rating, the improvements, the comment and where it was given', () => {
    // Act
    const feedback = Feedback.give(GIVEN);

    // Assert
    expect(feedback.toSnapshot()).toEqual(GIVEN);
  });

  it('should refuse feedback without a rating', () => {
    // Act & Assert
    expect(() => Feedback.give({ ...GIVEN, rating: null })).toThrow(RatingMissingError);
  });

  it.each([0, 6, 3.5])(
    'should refuse the rating %s, which is not one of the five faces',
    (rating) => {
      // Act & Assert
      expect(() => Feedback.give({ ...GIVEN, rating })).toThrow(InvalidRatingError);
    },
  );

  it('should keep no improvements when the player chose none', () => {
    // Act
    const feedback = Feedback.give({ ...GIVEN, improvements: [] });

    // Assert
    expect(feedback.toSnapshot().improvements).toEqual([]);
  });

  it('should keep each improvement once, in the order of the list', () => {
    // Act
    const feedback = Feedback.give({
      ...GIVEN,
      improvements: ['other', 'errors', 'dilemmas', 'errors'],
    });

    // Assert
    expect(feedback.toSnapshot().improvements).toEqual(['dilemmas', 'errors', 'other']);
  });

  it('should refuse an improvement that is not one of the list', () => {
    // Act & Assert
    expect(() => Feedback.give({ ...GIVEN, improvements: ['dilemmas', 'everything'] })).toThrow(
      UnknownImprovementError,
    );
  });

  it('should keep a comment without the improvement something else', () => {
    // Act
    const feedback = Feedback.give({ ...GIVEN, improvements: [], comment: 'Más dilemas' });

    // Assert
    expect(feedback.toSnapshot().comment).toBe('Más dilemas');
  });

  it('should keep a comment of 500 characters', () => {
    // Act
    const feedback = Feedback.give({ ...GIVEN, comment: 'a'.repeat(500) });

    // Assert
    expect(feedback.toSnapshot().comment).toHaveLength(500);
  });

  it('should refuse a comment of more than 500 characters', () => {
    // Act & Assert
    expect(() => Feedback.give({ ...GIVEN, comment: 'a'.repeat(501) })).toThrow(
      CommentTooLongError,
    );
  });

  it('should keep the comment without the spaces around it', () => {
    // Act
    const feedback = Feedback.give({ ...GIVEN, comment: `  Más dilemas\n` });

    // Assert
    expect(feedback.toSnapshot().comment).toBe('Más dilemas');
  });

  it('should keep no comment when the player wrote only spaces', () => {
    // Act
    const feedback = Feedback.give({ ...GIVEN, comment: ' \n ' });

    // Assert
    expect(feedback.toSnapshot().comment).toBeNull();
  });

  it('should come back from what was kept as it was given', () => {
    // Arrange
    const kept = Feedback.give({
      ...GIVEN,
      improvements: [],
      comment: null,
      ambience: null,
    }).toSnapshot();

    // Act
    const feedback = Feedback.fromSnapshot(kept);

    // Assert
    expect(feedback.toSnapshot()).toEqual(kept);
  });
});
