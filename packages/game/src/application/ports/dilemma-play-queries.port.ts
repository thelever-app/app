/** A dilemma and the version of it whose votes make the vote split. */
export interface PlayedVersion {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How the games played some dilemmas, without who: what their statistics count. */
export interface DilemmaPlayCounts {
  /** The games that revealed any of them, at any version. */
  readonly games: number;
  /** The votes to any of them, at any version. */
  readonly answers: number;
  /** How many times each emoji was sent to any of them. */
  readonly reactions: readonly { readonly reaction: string; readonly count: number }[];
  /** The position of the option of each vote to the versions given, the oldest game first. */
  readonly currentAnswers: readonly number[];
}

/** A dilemma whose likes and answers are counted: of every version, or only of the one given. */
export interface CountedDilemma {
  readonly dilemmaId: string;
  readonly version?: number;
}

/** How many answers the games gave a dilemma: the players its rating counts. */
export interface DilemmaAnswers {
  readonly dilemmaId: string;
  readonly answers: number;
}

/**
 * The reads of what the games of the rooms and the sent games kept of the dilemmas they revealed,
 * which outlives them.
 */
export interface DilemmaPlayQueries {
  countsOf(current: readonly PlayedVersion[]): Promise<DilemmaPlayCounts>;
  /** Of each of those dilemmas the games answered; one without answers is left out. */
  answersOf(dilemmas: readonly CountedDilemma[]): Promise<readonly DilemmaAnswers[]>;
}
