import { Rating } from '../../domain/vos/rating.vo.ts';
import { DilemmaChangedMeanwhileError } from '../errors/dilemma-changed-meanwhile.error.ts';
import { publicCountsOf } from '../public-counts.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';

/** What a dilemma in exploration takes to enter the general catalog. */
export interface ExplorationRules {
  /** How many players have to play it, in every language, before it is evaluated. */
  readonly players: number;
  /** The least rating that enters the general catalog. */
  readonly minimumRating: number;
}

export interface EvaluateExplorationOutput {
  /** How many entered the general catalog. */
  readonly entered: number;
}

/**
 * Evaluates the dilemmas in exploration enough players have played, each with its translations: one
 * the players value enough enters the general catalog in every language. The rest stay in it until
 * the next time, and so does one its creator changes meanwhile: players give so few likes that
 * having few does not say they dislike it.
 */
export class EvaluateExplorationUseCase {
  readonly #repository: DilemmaRepository;
  readonly #played: PlayedDilemmas;
  readonly #rules: ExplorationRules;
  readonly #transaction: Transaction;

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly played: PlayedDilemmas;
    readonly rules: ExplorationRules;
    /** Around each dilemma, so one that fails holds no other. */
    readonly transaction: Transaction;
  }) {
    this.#repository = ports.repository;
    this.#played = ports.played;
    this.#rules = ports.rules;
    this.#transaction = ports.transaction;
  }

  async execute(): Promise<EvaluateExplorationOutput> {
    let entered = 0;
    for (const id of await this.#repository.findIdsInExploration()) {
      if (await this.#enters(id)) entered += 1;
    }
    return { entered };
  }

  /** Puts it in the general catalog if the players value it enough, and says whether it did. */
  async #enters(id: string): Promise<boolean> {
    try {
      return await this.#transaction(async () => {
        const dilemma = await this.#repository.findById(id);
        if (dilemma?.status !== 'in-exploration') return false;
        const translations = await this.#repository.findTranslationsOf(id);
        const family = [dilemma, ...translations];
        const counts = await publicCountsOf(this.#played, family);
        if (counts.players < this.#rules.players) return false;
        if (Rating.of(counts).value < this.#rules.minimumRating) return false;
        // A translation that waits for the team joins them once approved.
        for (const member of family) {
          member.enterCatalog();
          await this.#repository.save(member);
        }
        return true;
      });
    } catch (error) {
      if (error instanceof DilemmaChangedMeanwhileError) return false;
      throw error;
    }
  }
}
