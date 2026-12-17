/** A version of a private dilemma the filter found doubtful, for a person of the curation team. */
export interface DoubtfulVersion {
  readonly dilemmaId: string;
  readonly version: number;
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
