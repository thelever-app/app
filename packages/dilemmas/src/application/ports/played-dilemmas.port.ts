/** A dilemma and the version of it whose answers make the vote split. */
export interface PlayedVersion {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How a dilemma and its translations were played in the games, as Partida counts them. */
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

/** A dilemma whose likes and answers are counted: of every version, or only of the one given. */
export interface CountedDilemma {
  readonly dilemmaId: string;
  readonly version?: number;
}

/** What the rating of a dilemma counts, as Partida keeps it. */
export interface LikesAndAnswers {
  readonly dilemmaId: string;
  /** The likes given in the reveal of a game. */
  readonly gameLikes: number;
  /** The likes given from the catalog. */
  readonly catalogLikes: number;
  /** The answers the games gave it: the players who played it. */
  readonly answers: number;
}

/** Where a player liked a dilemma: in the reveal of a game, or from the catalog. */
export interface PlayerLike {
  readonly dilemmaId: string;
  /** The version they liked. */
  readonly version: number;
  readonly givenIn: 'game' | 'catalog';
}

/** The games of the rooms and the sent games, and the likes of their players, which Partida keeps. */
export interface PlayedDilemmas {
  countsOf(current: readonly PlayedVersion[]): Promise<PlayCounts>;
  /** One for each dilemma asked, in the same order, with zeros for one nobody liked nor played. */
  likesAndAnswersOf(dilemmas: readonly CountedDilemma[]): Promise<readonly LikesAndAnswers[]>;
  /** Every dilemma the identity liked, wherever it liked it. */
  likesOf(identity: string): Promise<readonly PlayerLike[]>;
}
