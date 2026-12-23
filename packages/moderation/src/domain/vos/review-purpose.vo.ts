/**
 * Why a person has to decide on a version of a dilemma of a player: to play it in private, to play
 * the changes in one already in play, to publish it in the catalog, to publish the changes in one
 * already public, or to publish one of its automatic translations.
 */
export const REVIEW_PURPOSES = [
  'private',
  'private-changes',
  'publication',
  'public-changes',
  'translation',
] as const;
export type ReviewPurpose = (typeof REVIEW_PURPOSES)[number];
