/**
 * The rules the automatic filter checks a dilemma of a player against (glossary, «Filtro
 * automático»): offensive content, content prohibited even for adults, content aimed at someone in
 * the group, an identifiable real person, or something else.
 */
export const FILTER_RULES = [
  'offensive-content',
  'prohibited-content',
  'aimed-at-someone-in-the-group',
  'identifiable-real-person',
  'other',
] as const;

export type FilterRule = (typeof FILTER_RULES)[number];

/** What the filter decides: the dilemma passes, a person of the team decides on it, or it is rejected. */
export const FILTER_VERDICTS = ['approved', 'doubtful', 'rejected'] as const;

export type FilterVerdict = (typeof FILTER_VERDICTS)[number];

/** Why the filter did not approve a dilemma: the rule and the facts, as its creator reads them. */
export interface FilterReason {
  readonly rule: FilterRule;
  /** What the filter saw, in the language of the player, without personal data. */
  readonly facts: string;
  /**
   * With the rule identifiable-real-person, the words that name the person, as the player wrote
   * them, so the app can offer the gap in their place. Only the player who wrote them reads it.
   */
  readonly named?: string;
}

/** The section of the terms of use every rule of the filter applies. */
export const TERMS_SECTION = 'Normas';
