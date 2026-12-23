/**
 * Why a person has to decide: to play it in private, to play the changes in one already in play, to
 * publish it in the catalog, to publish the changes in one already public, or to publish one of its
 * automatic translations.
 */
export type ReviewPurpose =
  'private' | 'private-changes' | 'publication' | 'public-changes' | 'translation';

/** A version of a dilemma of a player a person of the curation team decides on. */
export interface DoubtfulVersion {
  readonly dilemmaId: string;
  readonly version: number;
  readonly purpose: ReviewPurpose;
  /** What the filter found; none in one it approved that is about someone in the group. */
  readonly reasons: readonly { readonly rule: string; readonly facts: string }[];
  /** The language it is written in, which the email of the decision is written in. */
  readonly language: string;
  readonly identity: string;
  readonly flaggedAt: Date;
}

/** Where the doubtful versions go: Moderation opens an issue with each one. */
export interface DoubtfulDilemmas {
  send(version: DoubtfulVersion): Promise<void>;
}
