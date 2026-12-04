import { describe, expect, it } from 'vitest';
import { WorldOutcomeDto } from '../../http/daily-dilemma.ts';

describe('WorldOutcomeDto', () => {
  it('should take a world result shown from the few answers of a daily dilemma', () => {
    const shown = {
      shown: true,
      answers: 7,
      options: [
        { optionId: 'TestOptionA', percentage: 71 },
        { optionId: 'TestOptionB', percentage: 29 },
      ],
      yours: { percentage: 71, predictionOff: 21 },
    };

    expect(WorldOutcomeDto.parse(shown)).toEqual(shown);
  });
});
