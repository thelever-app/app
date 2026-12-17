import { describe, expect, it } from 'vitest';
import { MeteredMessages } from '../../telemetry/metered-messages.ts';
import type { TranslationRequest } from '../../translation/anthropic-translator.ts';
import { recordMetrics } from '../support/recorded-metrics.ts';

const recorded = recordMetrics();

const REQUEST = {
  model: 'claude-haiku-5-5',
  max_tokens: 100,
  messages: [{ role: 'user', content: 'TestContent' }],
} as TranslationRequest;

describe('MeteredMessages', () => {
  it('should add the tokens of each answer by model, purpose and direction, and give the answer', async () => {
    // Arrange
    const answer = {
      stop_reason: 'end_turn',
      parsed_output: { verdict: 'approved' },
      usage: { input_tokens: 1200, output_tokens: 80 },
    };
    const messages = new MeteredMessages({ parse: async () => answer }, 'filter');

    // Act
    const response = await messages.parse(REQUEST);
    await messages.parse(REQUEST);

    // Assert
    expect(response).toBe(answer);
    const points = await recorded.pointsOf('thelever.claude.tokens');
    expect(points.map(({ attributes, value }) => ({ attributes, value }))).toEqual(
      expect.arrayContaining([
        {
          attributes: { model: 'claude-haiku-5-5', purpose: 'filter', direction: 'input' },
          value: 2400,
        },
        {
          attributes: { model: 'claude-haiku-5-5', purpose: 'filter', direction: 'output' },
          value: 160,
        },
      ]),
    );
  });
});
