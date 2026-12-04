import type { Dilemma } from '../entities/dilemma.ts';
import { NotADailyDilemmaError } from '../errors/not-a-daily-dilemma.error.ts';
import { hasGap } from '../vos/gap.ts';

/**
 * The two daily dilemmas of each day (glossary, «Dilema del día»): the classic one, suitable from
 * 16, for everyone, and the spicy one, only for adults.
 */
export type DailyAmbience = 'classic' | 'spicy';

export const DAILY_AMBIENCES: readonly DailyAmbience[] = ['classic', 'spicy'];

/**
 * Which daily dilemma the dilemma can be, by its minimum age: an original of the general catalog,
 * public, not compromising and without the gap, since it is also played alone; the classic one,
 * with reviewed arguments too, as it may get a page of the public web. Any other:
 * NotADailyDilemmaError.
 */
export function dailyAmbienceOf(dilemma: Dilemma): DailyAmbience {
  const refuse = (reason: string): never => {
    throw new NotADailyDilemmaError(dilemma.id, reason);
  };
  if (dilemma.translationOf) refuse('it is a translation');
  if (dilemma.visibility !== 'public' || dilemma.status !== 'in-catalog') {
    refuse('it is not in the general catalog');
  }
  if (dilemma.compromising) refuse('it is compromising');
  if (hasGap([dilemma.text, ...dilemma.options.map(({ text }) => text)])) refuse('it has the gap');
  if (!dilemma.isSuitableForMinors()) return 'spicy';
  if (!dilemma.arguments) refuse('its arguments are not reviewed');
  return 'classic';
}
