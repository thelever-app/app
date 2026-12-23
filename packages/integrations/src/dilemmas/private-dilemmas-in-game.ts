import type {
  CountedDilemma,
  LikesAndAnswers,
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PlayerLike,
  PrivateDilemmaRounds,
} from '@thelever-app/dilemmas';
import type {
  AnyDilemmaInPlay,
  CountDilemmaPlays,
  CountLikesAndAnswers,
  EmptyRoundsWith,
  ExportLikes,
} from '@thelever-app/game/published';

/**
 * The anticorruption layer between Dilemmas and Game for the dilemmas in the rooms: the rounds of
 * the open rooms a deleted or moderated dilemma leaves empty, and whether a game of an open room
 * still plays one.
 */
export class GamePrivateDilemmaRounds implements PrivateDilemmaRounds {
  readonly #emptyRoundsWith: EmptyRoundsWith;
  readonly #anyDilemmaInPlay: AnyDilemmaInPlay;

  constructor(emptyRoundsWith: EmptyRoundsWith, anyDilemmaInPlay: AnyDilemmaInPlay) {
    this.#emptyRoundsWith = emptyRoundsWith;
    this.#anyDilemmaInPlay = anyDilemmaInPlay;
  }

  async emptyRoundsWith(dilemmaIds: readonly string[]): Promise<void> {
    await this.#emptyRoundsWith.execute(dilemmaIds);
  }

  async anyInPlay(dilemmaIds: readonly string[]): Promise<boolean> {
    return this.#anyDilemmaInPlay.execute(dilemmaIds);
  }
}

/**
 * The anticorruption layer between Dilemmas and Game for how the dilemmas were played and liked:
 * the statistics and the rating Dilemmas shows.
 */
export class GamePlayedDilemmas implements PlayedDilemmas {
  readonly #countDilemmaPlays: CountDilemmaPlays;
  readonly #countLikesAndAnswers: CountLikesAndAnswers;
  readonly #exportLikes: ExportLikes;

  constructor(
    countDilemmaPlays: CountDilemmaPlays,
    countLikesAndAnswers: CountLikesAndAnswers,
    exportLikes: ExportLikes,
  ) {
    this.#countDilemmaPlays = countDilemmaPlays;
    this.#countLikesAndAnswers = countLikesAndAnswers;
    this.#exportLikes = exportLikes;
  }

  async likesAndAnswersOf(
    dilemmas: readonly CountedDilemma[],
  ): Promise<readonly LikesAndAnswers[]> {
    const counts = await this.#countLikesAndAnswers.execute(dilemmas);
    return counts.map(({ dilemmaId, gameLikes, catalogLikes, answers }) => ({
      dilemmaId,
      gameLikes,
      catalogLikes,
      answers,
    }));
  }

  async likesOf(identity: string): Promise<readonly PlayerLike[]> {
    const likes = (await this.#exportLikes.execute(identity)) ?? [];
    return likes.map(({ dilemmaId, version, givenIn }) => ({ dilemmaId, version, givenIn }));
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<PlayCounts> {
    const { games, answers, reactions, currentAnswers } =
      await this.#countDilemmaPlays.execute(current);
    return { games, answers, reactions, currentAnswers };
  }
}
