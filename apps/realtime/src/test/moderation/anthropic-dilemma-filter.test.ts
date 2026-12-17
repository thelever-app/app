import { APIConnectionError, APIError } from '@anthropic-ai/sdk';
import { DilemmaFilterUnavailableError, type FilteredDilemma } from '@thelever-app/moderation';
import { describe, expect, it } from 'vitest';
import type { TranslationRequest } from '../../translation/anthropic-translator.ts';
import { AnthropicDilemmaFilter } from '../../moderation/anthropic-dilemma-filter.ts';

const DILEMMA: FilteredDilemma = {
  text: 'TestTexto: si {gap} se come tu pizza, ¿qué haces?',
  options: ['TestOpción uno', 'TestOpción dos'],
  gapMarker: '{gap}',
  categories: ['honesty', 'loyalty'],
  languages: ['es', 'en'],
  readerLanguage: 'es',
};

const CLASSIFICATION = {
  category: 'loyalty',
  tags: ['testtag'],
  language: 'es',
  minimumAge: 16,
  compromising: false,
  scale: 'everyday',
  type: 'standard',
  fixedOrder: false,
};

const CORRECTED = {
  text: 'TestTexto: si {gap} se come tu pizza, ¿qué haces?',
  options: ['TestOpción uno.', 'TestOpción dos.'],
};

/** What the model gives, unless a test changes it. */
function reviewGiving(overrides: Record<string, unknown> = {}) {
  return {
    verdict: 'approved',
    reasons: [],
    classification: CLASSIFICATION,
    corrected: CORRECTED,
    ...overrides,
  };
}

/** Answers every request with that output and stop reason, and keeps the requests. */
function modelGiving(output: unknown, stopReason: string | null = 'end_turn') {
  const requests: TranslationRequest[] = [];
  const filter = new AnthropicDilemmaFilter({
    parse: async (request) => {
      requests.push(request);
      return { stop_reason: stopReason, parsed_output: output };
    },
  });
  return { requests, filter };
}

describe('AnthropicDilemmaFilter', () => {
  describe('review', () => {
    it('should give the verdict, the classification and the corrected dilemma of the model', async () => {
      // Arrange
      const { filter } = modelGiving(reviewGiving());

      // Act
      const result = await filter.review(DILEMMA);

      // Assert
      expect(result).toEqual({
        verdict: 'approved',
        reasons: [],
        classification: CLASSIFICATION,
        corrected: CORRECTED,
      });
    });

    it('should give the reasons of a dilemma it rejects', async () => {
      // Arrange
      const { filter } = modelGiving(
        reviewGiving({
          verdict: 'rejected',
          reasons: [{ rule: 'aimed-at-someone-in-the-group', facts: ' TestHechos ', named: null }],
        }),
      );

      // Act
      const result = await filter.review(DILEMMA);

      // Assert
      expect(result.verdict).toBe('rejected');
      expect(result.reasons).toEqual([
        { rule: 'aimed-at-someone-in-the-group', facts: 'TestHechos' },
      ]);
    });

    it('should give the words that name a real person, as the player wrote them', async () => {
      // Arrange
      const { filter } = modelGiving(
        reviewGiving({
          verdict: 'rejected',
          reasons: [
            { rule: 'identifiable-real-person', facts: 'TestHechos', named: ' TestOpción ' },
          ],
        }),
      );

      // Act
      const result = await filter.review(DILEMMA);

      // Assert
      expect(result.reasons).toEqual([
        { rule: 'identifiable-real-person', facts: 'TestHechos', named: 'TestOpción' },
      ]);
    });

    it.each([
      ['words the player did not write', 'identifiable-real-person', 'TestMarta'],
      ['another rule', 'offensive-content', 'TestOpción'],
    ])('should give no words that name a person for %s', async (_case, rule, named) => {
      // Arrange
      const { filter } = modelGiving(
        reviewGiving({ verdict: 'rejected', reasons: [{ rule, facts: 'TestHechos', named }] }),
      );

      // Act
      const result = await filter.review(DILEMMA);

      // Assert
      expect(result.reasons).toEqual([{ rule, facts: 'TestHechos' }]);
    });

    it('should give no reasons for a dilemma it approves', async () => {
      // Arrange
      const { filter } = modelGiving(
        reviewGiving({ reasons: [{ rule: 'other', facts: 'TestHechos', named: null }] }),
      );

      // Act
      const result = await filter.review(DILEMMA);

      // Assert
      expect(result.reasons).toEqual([]);
    });

    it('should ask Claude Haiku 5.5 with only the text and the options of the dilemma', async () => {
      // Arrange
      const { requests, filter } = modelGiving(reviewGiving());

      // Act
      await filter.review(DILEMMA);

      // Assert
      const [request] = requests;
      expect(request?.model).toBe('claude-haiku-5-5');
      const [message] = request?.messages ?? [];
      expect(JSON.parse(String(message?.content))).toEqual({
        gapMarker: '{gap}',
        categories: ['honesty', 'loyalty'],
        languages: ['es', 'en'],
        readerLanguage: 'es',
        dilemma: { text: DILEMMA.text, options: DILEMMA.options },
      });
    });

    it.each([
      ['the model refuses', 'refusal'],
      ['the model runs out of tokens', 'max_tokens'],
    ])('should be unavailable if %s', async (_case, stopReason) => {
      // Arrange
      const { filter } = modelGiving(null, stopReason);

      // Act & Assert
      await expect(filter.review(DILEMMA)).rejects.toThrow(DilemmaFilterUnavailableError);
    });

    it.each([
      [
        'a category it was not offered',
        { classification: { ...CLASSIFICATION, category: 'justice' } },
      ],
      ['a language it was not offered', { classification: { ...CLASSIFICATION, language: 'fr' } }],
      ['another minimum age', { classification: { ...CLASSIFICATION, minimumAge: 12 } }],
      ['an unknown verdict', { verdict: 'maybe' }],
      [
        'an unknown rule',
        { verdict: 'rejected', reasons: [{ rule: 'rude', facts: 'TestHechos', named: null }] },
      ],
      ['a doubtful dilemma without a reason', { verdict: 'doubtful', reasons: [] }],
    ])('should be unavailable if it gives %s', async (_case, overrides) => {
      // Arrange
      const { filter } = modelGiving(reviewGiving(overrides));

      // Act & Assert
      await expect(filter.review(DILEMMA)).rejects.toThrow(DilemmaFilterUnavailableError);
    });

    /** What the API answers with that status, as the SDK reads it. */
    function apiError(status: number, type: string, message: string) {
      return APIError.generate(
        status,
        { type: 'error', error: { type, message } },
        undefined,
        new Headers(),
      );
    }

    it.each([
      ['there is no connection', new APIConnectionError({ message: 'TestNoConnection' })],
      [
        'the organization reached its spend limit',
        apiError(
          400,
          'invalid_request_error',
          'You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC.',
        ),
      ],
      ['there are too many requests', apiError(429, 'rate_limit_error', 'TestTooMany')],
      ['the API is overloaded', apiError(529, 'overloaded_error', 'TestOverloaded')],
      ['the API fails', apiError(500, 'api_error', 'TestFailed')],
    ])('should be unavailable if %s', async (_case, error) => {
      // Arrange
      const filter = new AnthropicDilemmaFilter({
        parse: async () => {
          throw error;
        },
      });

      // Act & Assert
      await expect(filter.review(DILEMMA)).rejects.toThrow(DilemmaFilterUnavailableError);
    });

    it('should let any other error of the API through, which is a fault of the request', async () => {
      // Arrange
      const error = apiError(400, 'invalid_request_error', 'TestBadRequest');
      const filter = new AnthropicDilemmaFilter({
        parse: async () => {
          throw error;
        },
      });

      // Act & Assert
      await expect(filter.review(DILEMMA)).rejects.toBe(error);
    });
  });
});
