import { describe, expect, it } from 'vitest';
import { InvalidPredictionError } from '../../errors/invalid-prediction.error.ts';
import { WorldPrediction } from '../../vos/world-prediction.vo.ts';

describe('a prediction of the world', () => {
  it('shares 100 % among the options in steps of 5', () => {
    expect(new WorldPrediction([40, 60]).shares).toEqual([40, 60]);
    for (const shares of [[40, 50], [42, 58], [100], [-5, 105]]) {
      expect(() => new WorldPrediction(shares)).toThrow(InvalidPredictionError);
    }
  });

  it('takes the shares of the options as read, by their position', () => {
    const prediction = WorldPrediction.of(
      ['pull', 'wait'],
      [
        { optionId: 'wait', share: 70 },
        { optionId: 'pull', share: 30 },
      ],
    );

    expect(prediction.shares).toEqual([30, 70]);
    expect(prediction.sharesOf(['tirar', 'esperar'])).toEqual([
      { optionId: 'tirar', share: 30 },
      { optionId: 'esperar', share: 70 },
    ]);
  });

  it('has each option once', () => {
    expect(() =>
      WorldPrediction.of(
        ['pull', 'wait'],
        [
          { optionId: 'pull', share: 50 },
          { optionId: 'pull', share: 50 },
        ],
      ),
    ).toThrow(InvalidPredictionError);
  });
});
