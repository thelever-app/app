import { describe, expect, it } from 'vitest';
import { Dilemma } from '../../domain/entities/dilemma.ts';
import { FixedIdGenerator } from '../../domain/test/support/fixed-id-generator.ts';
import { worldOutcomeOf } from '../world-outcome.ts';

/** A dilemma of two options, as its current version reads. */
function twoOptions(): Dilemma {
  return Dilemma.create(
    {
      text: 'TestText',
      language: 'es',
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator('TestDilemma', 'TestDilemma-a', 'TestDilemma-b', 'TestDilemma-public'),
  );
}

describe('worldOutcomeOf', () => {
  it('should score the prediction of the world as in an anonymous room', () => {
    const outcome = worldOutcomeOf(
      twoOptions(),
      {
        published: new Map([
          [0, 15],
          [1, 5],
        ]),
        answers: 22,
      },
      0,
      [50, 50],
    );

    expect(outcome).toMatchObject({ shown: true, yours: { percentage: 75, points: 75 } });
  });

  it('should show how many answered right now while too few were published to show it', () => {
    const outcome = worldOutcomeOf(
      twoOptions(),
      { published: new Map([[0, 3]]), answers: 4 },
      0,
      [50, 50],
    );

    expect(outcome).toEqual({ shown: false, answers: 4, needed: 5 });
  });

  it('should give no points to a prediction of another number of options, made on a former version', () => {
    const outcome = worldOutcomeOf(
      twoOptions(),
      {
        published: new Map([
          [0, 15],
          [1, 5],
        ]),
        answers: 22,
      },
      0,
      [40, 30, 30],
    );

    expect(outcome).toMatchObject({
      shown: true,
      answers: 20,
      yours: { percentage: 75, points: null },
    });
  });
});
