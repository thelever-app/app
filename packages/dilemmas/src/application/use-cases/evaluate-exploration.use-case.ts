import type { Dilemma } from '../../domain/entities/dilemma.ts';
import { DilemmaChangedMeanwhileError } from '../errors/dilemma-changed-meanwhile.error.ts';
import { likedIn, publicCountsOf } from '../public-counts.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';

/** What a dilemma in exploration takes to enter the general catalog. */
export interface ExplorationRules {
  /** How many players have to play it, in every language, before it is evaluated. */
  readonly players: number;
  /** How many of them have to like it, without its creator, to enter the general catalog. */
  readonly minimumLikes: number;
}

export interface EvaluateExplorationOutput {
  /** How many entered the general catalog. */
  readonly entered: number;
}

/**
 * Evaluates the dilemmas in exploration enough players have played, each with its translations: one
 * liked by enough of them, without its creator, enters the general catalog in every language. The
 * rest stay in it until the next time, and so does one its creator changes meanwhile. It counts
 * likes and not their share, the rating: players give so few that a dilemma with only one would
 * move away from any share the more it is played.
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

  /** Puts it in the general catalog if enough players liked it, and says whether it did. */
  async #enters(id: string): Promise<boolean> {
    try {
      return await this.#transaction(async () => {
        const dilemma = await this.#repository.findById(id);
        if (dilemma?.status !== 'in-exploration') return false;
        const translations = await this.#repository.findTranslationsOf(id);
        const family = [dilemma, ...translations] as const;
        const counts = await publicCountsOf(this.#played, family);
        if (counts.players < this.#rules.players) return false;
        const likes =
          counts.gameLikes + counts.catalogLikes - (await this.#likesOfItsCreator(family));
        if (likes < this.#rules.minimumLikes) return false;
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

  /** How many likes its creator gave to a dilemma and its translations, of those that count. */
  async #likesOfItsCreator(family: readonly [Dilemma, ...Dilemma[]]): Promise<number> {
    const [{ creator }] = family;
    if (creator.type !== 'player') return 0;
    const likes = await this.#played.likesOf(creator.identity);
    return family.filter((member) => likedIn(likes, member) !== null).length;
  }
}
