import { describe, expect, it } from 'vitest';
import type { Review } from '../../../application/ports/dilemma-reviewer.port.ts';
import { ExpiringRecentReviews } from '../expiring-recent-reviews.ts';

const REVIEW: Review = {
  verdict: 'approved',
  reasons: [],
  classification: {
    category: 'honesty',
    tags: [],
    language: 'es',
    minimumAge: 16,
    compromising: false,
    scale: 'everyday',
    type: 'standard',
    fixedOrder: false,
  },
};

describe('ExpiringRecentReviews', () => {
  it('should give back the review of that player and content', () => {
    // Arrange
    const reviews = new ExpiringRecentReviews(() => 0);
    reviews.keep('TestIdentity', 'TestKey', REVIEW);

    // Act & Assert
    expect(reviews.find('TestIdentity', 'TestKey')).toBe(REVIEW);
    expect(reviews.find('TestOther', 'TestKey')).toBeUndefined();
  });

  it('should forget a review after half an hour', () => {
    // Arrange
    let now = 0;
    const reviews = new ExpiringRecentReviews(() => now);
    reviews.keep('TestIdentity', 'TestKey', REVIEW);
    now = 30 * 60 * 1000 + 1;

    // Act & Assert
    expect(reviews.find('TestIdentity', 'TestKey')).toBeUndefined();
  });
});
