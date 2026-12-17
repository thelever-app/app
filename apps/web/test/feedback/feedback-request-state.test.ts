import { afterEach, describe, expect, it } from 'vitest';
import {
  feedbackDueAfter,
  rememberFeedbackAsked,
  rememberFinishedExperience,
} from '../../src/feedback/feedback-request-state.ts';

afterEach(() => {
  localStorage.clear();
});

/** Test data: a browser that blocks the storage of the device, which throws on any use of it. */
const BLOCKED = () => {
  throw new DOMException('The storage of the device is blocked', 'SecurityError');
};

describe('feedbackDueAfter', () => {
  it('should not ask after the first experience the device finishes', () => {
    // Act & Assert
    expect(feedbackDueAfter('game-1')).toBe(false);
  });

  it('should ask after the second experience the device finishes', () => {
    // Arrange
    rememberFinishedExperience('game-1');

    // Act & Assert
    expect(feedbackDueAfter('daily-2026-12-17-classic')).toBe(true);
  });

  it('should not count the same experience twice, as when its end shows again', () => {
    // Arrange
    rememberFinishedExperience('game-1');
    rememberFinishedExperience('game-1');

    // Act & Assert
    expect(feedbackDueAfter('game-1')).toBe(false);
  });

  it('should keep asking after the experiences that follow until it has asked', () => {
    // Arrange
    rememberFinishedExperience('game-1');
    rememberFinishedExperience('game-2');

    // Act & Assert
    expect(feedbackDueAfter('game-3')).toBe(true);
  });

  it('should never ask again once it asked', () => {
    // Arrange
    rememberFinishedExperience('game-1');
    rememberFeedbackAsked();
    rememberFinishedExperience('game-2');

    // Act & Assert
    expect(feedbackDueAfter('game-3')).toBe(false);
  });

  it('should never ask where the browser keeps nothing, and not fail', () => {
    // Act
    rememberFinishedExperience('game-1', BLOCKED);
    rememberFeedbackAsked(BLOCKED);

    // Assert
    expect(feedbackDueAfter('game-2', BLOCKED)).toBe(false);
  });
});
