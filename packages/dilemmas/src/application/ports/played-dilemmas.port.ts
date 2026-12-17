/** A dilemma and the version of it whose answers make the vote split. */
export interface PlayedVersion {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How a dilemma and its translations were played, as Partida counts them. */
export interface PlayCounts {
  /** The games that played any of them, at any version. */
  readonly games: number;
  /** The answers to any of them, at any version. */
  readonly answers: number;
  /** How many times each reaction was sent to any of them. */
  readonly reactions: readonly { readonly reaction: string; readonly count: number }[];
  /**
   * The position of the option each answer to the current version chose, the oldest first, in
   * every language: option n of a translation is option n of its original.
   */
  readonly currentAnswers: readonly number[];
}

/** The games of the rooms, which Partida keeps. */
export interface PlayedDilemmas {
  countsOf(current: readonly PlayedVersion[]): Promise<PlayCounts>;
}
