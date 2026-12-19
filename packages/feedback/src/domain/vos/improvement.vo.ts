import { UnknownImprovementError } from '../errors/unknown-improvement.error.ts';

/**
 * What the player would improve of TheLever: the dilemmas, the predictions, understanding the
 * game, inviting the group, errors or slowness, or something else.
 */
export const IMPROVEMENTS = [
  'dilemmas',
  'predictions',
  'rules',
  'inviting',
  'errors',
  'other',
] as const;

export type Improvement = (typeof IMPROVEMENTS)[number];

/** The improvements of a feedback, none, one or several: each once, in the order of the list. */
export class ImprovementsVO {
  readonly value: readonly Improvement[];

  constructor(chosen: readonly string[]) {
    const unknown = chosen.find((improvement) => !isImprovement(improvement));
    if (unknown !== undefined) throw new UnknownImprovementError(unknown);
    this.value = IMPROVEMENTS.filter((improvement) => chosen.includes(improvement));
  }
}

function isImprovement(improvement: string): improvement is Improvement {
  return (IMPROVEMENTS as readonly string[]).includes(improvement);
}
