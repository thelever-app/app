import { AutomaticFilterUnavailableError } from '@thelever-app/dilemmas';
import { DilemmaFilterUnavailableError } from '@thelever-app/moderation/published';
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
          corrected: null,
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

  it.each([[{ text: 'TestQuestion?', options: ['TestYes.', 'TestNo.'] }], [null]])(
    'should hand Dilemmas the spelling the filter corrected: %o',
    async (corrected) => {
      // Arrange
      const reviewer = new ModerationDilemmaReviewer(
        {
          execute: async () => ({
            verdict: 'approved',
            reasons: [],
            classification: CLASSIFICATION,
            corrected,
          }),
        },
        ['es'],
      );

      // Act
      const review = await reviewer.review({
        text: 'TestQuestion',
        options: ['TestYes', 'TestNo'],
        readerLanguage: 'es',
      });

      // Assert
      expect(review.corrected).toEqual(corrected ?? undefined);
    },
  );

  it('should tell Dilemmas the filter is unavailable when Moderation says so', async () => {
    // Arrange
    const reviewer = new ModerationDilemmaReviewer(
      {
        execute: async () => {
          throw new DilemmaFilterUnavailableError('TestReason');
        },
      },
      ['es'],
    );

    // Act
    const act = reviewer.review({
      text: 'TestText',
      options: ['TestSí', 'TestNo'],
      readerLanguage: 'es',
    });

    // Assert
    await expect(act).rejects.toThrow(AutomaticFilterUnavailableError);
  });
});
