import { describe, expect, it } from 'vitest';
import { Dilemma } from '../../entities/dilemma.ts';
import { NotADailyDilemmaError } from '../../errors/not-a-daily-dilemma.error.ts';
import { dailyAmbienceOf } from '../../services/daily-dilemma.ts';
import type { MinimumAge } from '../../vos/minimum-age.vo.ts';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';

function curated({
  minimumAge = 16,
  compromising = false,
  text = 'TestText',
  argued = true,
}: {
  minimumAge?: MinimumAge;
  compromising?: boolean;
  text?: string;
  argued?: boolean;
} = {}): Dilemma {
  const dilemma = Dilemma.create(
    {
      text,
      language: 'es',
      name: 'TestName',
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge,
      type: 'standard',
      compromising,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator('dlm-1', 'dlm-1-a', 'dlm-1-b', 'TestPublicId'),
  );
  if (argued) {
    dilemma.argue({
      options: [
        { optionId: 'dlm-1-a', for: 'TestFor', against: 'TestAgainst' },
        { optionId: 'dlm-1-b', for: 'TestFor', against: 'TestAgainst' },
      ],
    });
  }
  return dilemma;
}

describe('dailyAmbienceOf', () => {
  it('should make a dilemma from 16 with reviewed arguments a classic daily dilemma', () => {
    expect(dailyAmbienceOf(curated())).toBe('classic');
  });

  it('should make a dilemma for adults a spicy daily dilemma, with or without arguments', () => {
    expect(dailyAmbienceOf(curated({ minimumAge: 18, argued: false }))).toBe('spicy');
  });

  it('should refuse a classic one without reviewed arguments', () => {
    expect(() => dailyAmbienceOf(curated({ argued: false }))).toThrow(NotADailyDilemmaError);
  });

  it('should refuse a compromising one', () => {
    expect(() => dailyAmbienceOf(curated({ compromising: true }))).toThrow(NotADailyDilemmaError);
  });

  it('should refuse one with the gap, which nobody can fill when playing alone', () => {
    expect(() => dailyAmbienceOf(curated({ text: 'Who of {gap} would lie?' }))).toThrow(
      NotADailyDilemmaError,
    );
  });

  it('should refuse one that is not in the catalog', () => {
    const withdrawn = curated();
    withdrawn.withdraw();

    expect(() => dailyAmbienceOf(withdrawn)).toThrow(NotADailyDilemmaError);
  });
});
