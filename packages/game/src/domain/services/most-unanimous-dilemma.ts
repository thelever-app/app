import { MINIMUM_VOTES_TO_SHOW } from '../vos/votes-to-show.ts';

/**
 * Of the dilemmas played, the one where the group agreed the most: the largest share of its votes
 * in one option. The first one on a tie. Only the dilemmas with at least 3 votes, whose
 * distribution can be shown; null without any.
 */
export function mostUnanimousDilemma(
  dilemmas: readonly {
    readonly dilemmaId: string;
    readonly distribution: readonly { readonly optionId: string; readonly count: number }[] | null;
  }[],
): string | null {
  let best: { readonly dilemmaId: string; readonly share: number } | null = null;
  for (const { dilemmaId, distribution } of dilemmas) {
    const votes = distribution?.reduce((total, { count }) => total + count, 0) ?? 0;
    if (!distribution || votes < MINIMUM_VOTES_TO_SHOW) continue;
    const share = Math.max(...distribution.map(({ count }) => count)) / votes;
    if (best === null || share > best.share) best = { dilemmaId, share };
  }
  return best?.dilemmaId ?? null;
}
