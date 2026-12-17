import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import { familyIdsOf } from '../dilemma-family.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PrivateDilemmaRounds } from '../ports/private-dilemma-rounds.port.ts';
import type { Dilemma, Rejection } from '../../domain/entities/dilemma.ts';

/** What Moderation does to a dilemma: hide it while the team decides, restore it or withdraw it. */
export type ModerationAction = 'hide' | 'restore' | 'withdraw';

export interface ModerateDilemmaInput {
  readonly dilemmaId: string;
  readonly action: ModerationAction;
  /** Why the team withdrew it, for the creator of a dilemma of a player. */
  readonly statement?: Rejection;
}

/** How another context moderates a dilemma of the catalog. */
export interface ModerateDilemma {
  execute(input: ModerateDilemmaInput): Promise<void>;
}

const ACTIONS: Readonly<
  Record<ModerationAction, (dilemma: Dilemma, statement: Rejection | undefined) => void>
> = {
  hide: (dilemma) => dilemma.hideByReports(),
  restore: (dilemma) => dilemma.restoreAfterReports(),
  withdraw: (dilemma, statement) => dilemma.withdrawByModeration(statement),
};

/**
 * Moderation hides, restores or withdraws a dilemma with the original and every translation of
 * it: what makes one out of place makes all of them. One hidden or withdrawn leaves the rounds of
 * the open rooms that had it empty; restoring it puts it back in none.
 */
export class ModerateDilemmaUseCase implements ModerateDilemma {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #languages: readonly string[];
  readonly #rounds: PrivateDilemmaRounds;

  /** `languages`: every language a dilemma of the catalog is played in, as for loading it. */
  constructor(
    dilemmaRepository: DilemmaRepository,
    languages: readonly string[],
    rounds: PrivateDilemmaRounds,
  ) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#languages = languages;
    this.#rounds = rounds;
  }

  async execute({ dilemmaId, action, statement }: ModerateDilemmaInput): Promise<void> {
    let found = false;
    const family = await familyIdsOf(this.#dilemmaRepository, dilemmaId, this.#languages);
    for (const id of family) {
      const dilemma = await this.#dilemmaRepository.findById(id);
      if (!dilemma) continue;
      found = true;
      ACTIONS[action](dilemma, statement);
      await this.#dilemmaRepository.save(dilemma);
    }
    if (!found) throw new DilemmaNotFoundError(dilemmaId);
    if (action !== 'restore') await this.#rounds.emptyRoundsWith(family);
  }
}
