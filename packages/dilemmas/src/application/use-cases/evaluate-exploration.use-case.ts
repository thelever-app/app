import type { Dilemma } from '../../domain/entities/dilemma.ts';
import { Rating } from '../../domain/vos/rating.vo.ts';
import { DilemmaChangedMeanwhileError } from '../errors/dilemma-changed-meanwhile.error.ts';
import { publicCountsOf } from '../public-counts.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import type { PrivateDilemmaRounds } from '../ports/private-dilemma-rounds.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';

/** When a dilemma leaves the exploration, and what it takes to enter the general catalog. */
export interface ExplorationRules {
  /** How many players have to play it, in every language, before it is evaluated. */
  readonly players: number;
  /** The least rating that enters the general catalog. */
  readonly minimumRating: number;
}

export interface EvaluateExplorationOutput {
  /** How many entered the general catalog, and how many are private again. */
  readonly entered: number;
  readonly left: number;
}

/**
 * Evaluates the dilemmas in exploration enough players have played, each with its translations: one
 * the players value enough enters the general catalog in every language, and any other leaves the
 * exploration, is private again and leaves the rounds of the open rooms that had it. The rest stay
 * in it, and so does one its creator changes meanwhile, until the next time.
 */
export class EvaluateExplorationUseCase {
  readonly #repository: DilemmaRepository;
  readonly #played: PlayedDilemmas;
  readonly #rounds: PrivateDilemmaRounds;
  readonly #rules: ExplorationRules;
  readonly #transaction: Transaction;

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly played: PlayedDilemmas;
    readonly rounds: PrivateDilemmaRounds;
    readonly rules: ExplorationRules;
    /** Around each dilemma, so one that fails holds no other. */
    readonly transaction: Transaction;
  }) {
    this.#repository = ports.repository;
    this.#played = ports.played;
    this.#rounds = ports.rounds;
    this.#rules = ports.rules;
    this.#transaction = ports.transaction;
  }

  async execute(): Promise<EvaluateExplorationOutput> {
    let entered = 0;
    let left = 0;
    for (const id of await this.#repository.findIdsInExploration()) {
      const outcome = await this.#evaluate(id);
      if (outcome === 'entered') entered += 1;
      if (outcome === 'left') left += 1;
    }
    return { entered, left };
  }

  async #evaluate(id: string): Promise<'entered' | 'left' | 'stays'> {
    try {
      return await this.#transaction(async () => {
        const dilemma = await this.#repository.findById(id);
        if (dilemma?.status !== 'in-exploration') return 'stays';
        const translations = await this.#repository.findTranslationsOf(id);
        const family = [dilemma, ...translations];
        const counts = await publicCountsOf(this.#played, family);
        if (counts.players < this.#rules.players) return 'stays';
        const enters = Rating.of(counts).value >= this.#rules.minimumRating;
        if (enters) this.#enter(dilemma, translations);
        else this.#leave(dilemma, translations);
        for (const member of family) await this.#repository.save(member);
        if (enters) return 'entered';
        await this.#rounds.emptyRoundsWith(family.map((member) => member.id));
        return 'left';
      });
    } catch (error) {
      if (error instanceof DilemmaChangedMeanwhileError) return 'stays';
      throw error;
    }
  }

  #enter(dilemma: Dilemma, translations: readonly Dilemma[]): void {
    dilemma.enterCatalog();
    // A translation that waits for the team joins them once approved.
    for (const translation of translations) translation.enterCatalog();
  }

  #leave(dilemma: Dilemma, translations: readonly Dilemma[]): void {
    dilemma.leaveExploration();
    for (const translation of translations) {
      if (dilemma.visibility === 'private') translation.followPublicationOf(dilemma, 'approved');
      else translation.withdraw();
    }
  }
}
