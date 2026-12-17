import type {
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PrivateDilemmaRounds,
} from '@thelever-app/dilemmas';
import type {
  AnyDilemmaInPlay,
  CountPrivatePlays,
  EmptyRoundsWith,
} from '@thelever-app/game/published';

/**
 * The anticorruption layer between Dilemmas and Game for the dilemmas in the rooms: the rounds of
 * the open rooms a deleted or moderated dilemma leaves empty, whether a game of an open room still
 * plays one, and how the games played a private one.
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

export class GamePlayedDilemmas implements PlayedDilemmas {
  readonly #countPrivatePlays: CountPrivatePlays;

  constructor(countPrivatePlays: CountPrivatePlays) {
    this.#countPrivatePlays = countPrivatePlays;
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<PlayCounts> {
    const { games, answers, reactions, currentAnswers } =
      await this.#countPrivatePlays.execute(current);
    return { games, answers, reactions, currentAnswers };
  }
}
