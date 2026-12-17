import { describe, expect, it } from 'vitest';
import { ModerationDilemmaReviewer } from '../private-dilemmas-in-moderation.ts';

const CLASSIFICATION = {
  category: 'honesty',
  tags: ['testtag'],
  language: 'es',
  minimumAge: 16 as const,
  compromising: false,
  scale: 'everyday' as const,
  type: 'standard' as const,
  fixedOrder: false,
};

describe('ModerationDilemmaReviewer', () => {
  it('should hand Dilemmas the reasons of the filter, with the words that name a real person', async () => {
    // Arrange
    const reviewer = new ModerationDilemmaReviewer(
      {
        execute: async () => ({
          verdict: 'rejected',
          reasons: [
            {
              rule: 'identifiable-real-person',
              facts: 'TestFacts',
              termsSection: 'TestSection',
              named: 'TestMarta',
            },
            { rule: 'offensive-content', facts: 'TestOther', termsSection: 'TestSection' },
          ],
          classification: CLASSIFICATION,
        }),
      },
      ['es'],
    );

    // Act
    const review = await reviewer.review({
      text: 'TestMarta te pide un secreto. ¿Qué haces?',
      options: ['TestSí', 'TestNo'],
      readerLanguage: 'es',
    });

    // Assert
    expect(review.reasons).toEqual([
      {
        rule: 'identifiable-real-person',
        facts: 'TestFacts',
        termsSection: 'TestSection',
        named: 'TestMarta',
      },
      { rule: 'offensive-content', facts: 'TestOther', termsSection: 'TestSection' },
    ]);
  });
});
