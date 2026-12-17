import type {
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PrivateDilemmaRounds,
} from '@thelever-app/dilemmas';
import type { CountPrivatePlays, EmptyRoundsWith } from '@thelever-app/game/published';

/**
 * The anticorruption layer between Dilemmas and Game for the private dilemmas of players: the
 * rounds of the open rooms a deleted dilemma leaves empty, and how the games played one.
 */
export class GamePrivateDilemmaRounds implements PrivateDilemmaRounds {
  readonly #emptyRoundsWith: EmptyRoundsWith;

  constructor(emptyRoundsWith: EmptyRoundsWith) {
    this.#emptyRoundsWith = emptyRoundsWith;
  }

  async emptyRoundsWith(dilemmaIds: readonly string[]): Promise<void> {
    await this.#emptyRoundsWith.execute(dilemmaIds);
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
