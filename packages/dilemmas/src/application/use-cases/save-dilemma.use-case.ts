import { Dilemma } from '../../domain/entities/dilemma.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import { AdultsOnlyDilemmaForAMinorError } from '../errors/adults-only-dilemma-for-a-minor.error.ts';
import { DilemmaRejectedByFilterError } from '../errors/dilemma-rejected-by-filter.error.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { DilemmaReviewer } from '../ports/dilemma-reviewer.port.ts';
import type { DoubtfulDilemmas } from '../ports/doubtful-dilemmas.port.ts';
import type { RecentReviews } from '../ports/recent-reviews.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';
import type { Translator } from '../ports/translator.port.ts';
import { ensureNotBlocked, publishTranslations, reviewTranslations } from '../publishing.ts';
import {
  languageOf,
  ownDilemmaOf,
  reviewOf,
  takeDailyRequest,
  translationsOf,
} from '../private-dilemmas.ts';

export interface SaveDilemmaInput {
  readonly identity: string;
  /** The dilemma it changes; none to create one. */
  readonly dilemmaId?: string;
  readonly text: string;
  /** Between 2 and 4: an option with an id is one the dilemma keeps, one without an id is new. */
  readonly options: readonly { readonly id?: string; readonly text: string }[];
  /** The language of the app of the player, which the reasons are written in. */
  readonly readerLanguage: string;
  readonly underEighteen: boolean;
}

export interface SaveDilemmaOutput {
  readonly dilemmaId: string;
  /** Whether anything changed: an edit with the content it has changes nothing. */
  readonly changed: boolean;
  /** Played from now, in private or in exploration; or in review until the curation team decides. */
  readonly status: 'approved' | 'in-exploration' | 'in-review';
  /** Whether the changes wait in review while games play the version before them. */
  readonly changesInReview: boolean;
}

/**
 * A player saves a dilemma from the preview, a new one, which is private, or changes in one: what
 * the automatic filter rejects is not saved; what it approves is played at once, translated into
 * every language of the app; what it finds doubtful waits for the curation team, with changes apart
 * while games play the version before them. A public dilemma goes back to the exploration with its
 * changes, in every language whose translation the filter approves too.
 */
export class SaveDilemmaUseCase {
  readonly #repository: DilemmaRepository;
  readonly #reviewer: DilemmaReviewer;
  readonly #blockedCreators: BlockedCreators;
  readonly #recentReviews: RecentReviews;
  readonly #translator: Translator;
  readonly #doubtful: DoubtfulDilemmas;
  readonly #transaction: Transaction;
  readonly #idGenerator: IdGenerator;
  readonly #clock: Clock;
  readonly #languages: readonly string[];
  readonly #dailyRequests: DailyRequests;
  readonly #dailyLimit: number;

  /**
   * `languages`: every language of the app, which each dilemma is translated into; `dailyLimit`:
   * the saves each player may ask for each day (UTC).
   */
  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly reviewer: DilemmaReviewer;
    readonly blockedCreators: BlockedCreators;
    readonly recentReviews: RecentReviews;
    readonly translator: Translator;
    readonly doubtful: DoubtfulDilemmas;
    /** Only around what is kept: the filter and the translator answer before it starts. */
    readonly transaction: Transaction;
    readonly idGenerator: IdGenerator;
    readonly clock: Clock;
    readonly languages: readonly string[];
    readonly dailyRequests: DailyRequests;
    readonly dailyLimit: number;
  }) {
    this.#repository = ports.repository;
    this.#reviewer = ports.reviewer;
    this.#blockedCreators = ports.blockedCreators;
    this.#recentReviews = ports.recentReviews;
    this.#translator = ports.translator;
    this.#doubtful = ports.doubtful;
    this.#transaction = ports.transaction;
    this.#idGenerator = ports.idGenerator;
    this.#clock = ports.clock;
    this.#languages = ports.languages;
    this.#dailyRequests = ports.dailyRequests;
    this.#dailyLimit = ports.dailyLimit;
  }

  async execute(input: SaveDilemmaInput): Promise<SaveDilemmaOutput> {
    const { identity, readerLanguage } = input;
    await ensureNotBlocked(this.#blockedCreators, identity);
    const existing =
      input.dilemmaId === undefined
        ? undefined
        : await ownDilemmaOf(this.#repository, identity, input.dilemmaId);
    await takeDailyRequest(
      { dailyRequests: this.#dailyRequests, clock: this.#clock },
      identity,
      'save',
      this.#dailyLimit,
    );
    const review = await reviewOf(
      { reviewer: this.#reviewer, recentReviews: this.#recentReviews },
      identity,
      { text: input.text, options: input.options.map(({ text }) => text), readerLanguage },
    );
    if (review.verdict === 'rejected') throw new DilemmaRejectedByFilterError(review.reasons);
    if (input.underEighteen && review.classification.minimumAge === 18) {
      throw new AdultsOnlyDilemmaForAMinorError();
    }

    const { category, tags, minimumAge, compromising, scale, type, fixedOrder } =
      review.classification;
    const content = {
      text: input.text,
      options: input.options,
      category,
      tags,
      minimumAge,
      compromising,
      scale,
      type,
      fixedOrder,
    };
    let dilemma: Dilemma;
    if (existing) {
      dilemma = existing;
      const changed = dilemma.edit(content, review.verdict, this.#idGenerator);
      if (!changed) return this.#outputOf(dilemma, false);
    } else {
      dilemma = Dilemma.createPrivate(
        { ...content, language: languageOf(review, readerLanguage, this.#languages) },
        identity,
        review.verdict,
        this.#idGenerator,
      );
    }

    // Changes in review are translated once approved; anything else, now.
    const translations = dilemma.pending
      ? []
      : await translationsOf(dilemma, {
          repository: this.#repository,
          translator: this.#translator,
          idGenerator: this.#idGenerator,
          languages: this.#languages,
        });
    const isPublic = dilemma.visibility === 'public';
    const reviewed = isPublic
      ? await reviewTranslations(this.#reviewer, translations, dilemma)
      : [];
    await this.#transaction(async () => {
      await this.#repository.save(dilemma);
      if (isPublic) {
        await publishTranslations(dilemma, reviewed, {
          repository: this.#repository,
          doubtful: this.#doubtful,
          identity,
          at: this.#clock.now(),
        });
      } else {
        for (const translation of translations) await this.#repository.save(translation);
      }
      if (dilemma.pending || review.verdict === 'doubtful') {
        await this.#doubtful.send({
          dilemmaId: dilemma.id,
          version: dilemma.pending?.number ?? dilemma.version,
          purpose: !dilemma.pending ? 'private' : isPublic ? 'public-changes' : 'private-changes',
          reasons: review.reasons.map(({ rule, facts }) => ({ rule, facts })),
          language: dilemma.language,
          identity,
          flaggedAt: this.#clock.now(),
        });
      }
    });
    return this.#outputOf(dilemma, true);
  }

  #outputOf(dilemma: Dilemma, changed: boolean): SaveDilemmaOutput {
    return {
      dilemmaId: dilemma.id,
      changed,
      status:
        dilemma.status === 'approved' || dilemma.status === 'in-exploration'
          ? dilemma.status
          : 'in-review',
      changesInReview: dilemma.pending !== undefined,
    };
  }
}
