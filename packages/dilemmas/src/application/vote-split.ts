/** How many answers the vote split needs, and how many more before it is calculated again. */
export const SPLIT_STEP = 20;

/** At most how many answers off the majority hide the split, which would show who they are. */
const FEWEST_OFF_THE_MAJORITY = 2;

/**
 * How the answers to a version split among its options, as whole percentages that add up to 100:
 * with the first multiple of 20 answers, so it only changes every 20 new answers; none below 20
 * answers, or when almost everyone chose the same.
 */
export function voteSplitOf(
  positions: readonly number[],
  optionCount: number,
): { readonly answers: number; readonly percentages: readonly number[] } | null {
  const answers = Math.floor(positions.length / SPLIT_STEP) * SPLIT_STEP;
  if (answers === 0) return null;
  const counts = Array.from({ length: optionCount }, () => 0);
  for (const position of positions.slice(0, answers)) {
    if (position >= 0 && position < optionCount) counts[position]! += 1;
  }
  const counted = counts.reduce((sum, count) => sum + count, 0);
  if (counted === 0 || counted - Math.max(...counts) <= FEWEST_OFF_THE_MAJORITY) return null;
  return { answers, percentages: wholePercentages(counts, counted) };
}

/** Whole percentages that add up to 100: the largest remainders get the points left. */
function wholePercentages(counts: readonly number[], total: number): number[] {
  const exact = counts.map((count) => (count * 100) / total);
  const whole = exact.map(Math.floor);
  let left = 100 - whole.reduce((sum, value) => sum + value, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left === 0) break;
    whole[index]! += 1;
    left -= 1;
  }
  return whole;
}
