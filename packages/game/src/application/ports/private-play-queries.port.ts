/** A dilemma and the version of it whose votes make the vote split. */
export interface PlayedVersion {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How the games played some dilemmas, without who: what their creator's statistics count. */
export interface PrivatePlayCounts {
  /** The games that revealed any of them, at any version. */
  readonly games: number;
  /** The votes to any of them, at any version. */
  readonly answers: number;
  /** How many times each emoji was sent to any of them. */
  readonly reactions: readonly { readonly reaction: string; readonly count: number }[];
  /** The position of the option of each vote to the versions given, the oldest game first. */
  readonly currentAnswers: readonly number[];
}

/** The reads of what the games kept of the private dilemmas they played. */
export interface PrivatePlayQueries {
  countsOf(current: readonly PlayedVersion[]): Promise<PrivatePlayCounts>;
}
