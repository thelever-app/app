import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import { DilemmaRejectedByFilterError } from '../errors/dilemma-rejected-by-filter.error.ts';
import { TranslationChangesTheDilemmaError } from '../errors/translation-changes-the-dilemma.error.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { DilemmaReviewer } from '../ports/dilemma-reviewer.port.ts';
import { privateDilemmaOf, takeDailyRequest } from '../private-dilemmas.ts';
import { differsInTheGap, ensureNotBlocked, isStricterThan } from '../publishing.ts';

export interface CorrectTranslationInput {
  readonly identity: string;
  /** The dilemma translated, not the translation. */
  readonly dilemmaId: string;
  readonly language: string;
  readonly text: string;
  /** Option n translates option n of the dilemma. */
  readonly options: readonly string[];
  /** The language of the app of the player, which the reasons are written in. */
  readonly readerLanguage: string;
}

/**
 * A player reviews an automatic translation of a private dilemma before publishing it, corrected or
 * as it is. What they change passes the automatic filter too: only what it approves is kept, since
 * the automatic translation is still there; and a translation may not be for older players, nor
 * more compromising, than its original, nor be about someone in the group if its original is not.
 */
export class CorrectTranslationUseCase {
  readonly #repository: DilemmaRepository;
  readonly #reviewer: DilemmaReviewer;
  readonly #blockedCreators: BlockedCreators;
  readonly #dailyRequests: DailyRequests;
  readonly #clock: Clock;
  readonly #dailyLimit: number;

  /** `dailyLimit`: the saves each player may ask for each day (UTC): a correction counts as one. */
  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly reviewer: DilemmaReviewer;
    readonly blockedCreators: BlockedCreators;
    readonly dailyRequests: DailyRequests;
    readonly clock: Clock;
    readonly dailyLimit: number;
  }) {
    this.#repository = ports.repository;
    this.#reviewer = ports.reviewer;
    this.#blockedCreators = ports.blockedCreators;
    this.#dailyRequests = ports.dailyRequests;
    this.#clock = ports.clock;
    this.#dailyLimit = ports.dailyLimit;
  }

  async execute(input: CorrectTranslationInput): Promise<void> {
    const { identity, language, text, options, readerLanguage } = input;
    await ensureNotBlocked(this.#blockedCreators, identity);
    const dilemma = await privateDilemmaOf(this.#repository, identity, input.dilemmaId);
    const translation = (await this.#repository.findTranslationsOf(dilemma.id)).find(
      (candidate) => candidate.language === language,
    );
    if (!translation) throw new DilemmaNotFoundError(input.dilemmaId);
    const before = translation.version;
    translation.correctTranslation({ text, options });
    if (translation.version !== before) {
      if (differsInTheGap({ text, options }, dilemma)) {
        throw new TranslationChangesTheDilemmaError();
      }
      await takeDailyRequest(
        { dailyRequests: this.#dailyRequests, clock: this.#clock },
        identity,
        'save',
        this.#dailyLimit,
      );
      const review = await this.#reviewer.review({ text, options, readerLanguage });
      if (review.verdict !== 'approved') throw new DilemmaRejectedByFilterError(review.reasons);
      if (isStricterThan(review, dilemma)) throw new TranslationChangesTheDilemmaError();
      // One the curation team rejected is in play again, corrected.
      translation.followStatusOf(dilemma);
    }
    await this.#repository.save(translation);
  }
}
