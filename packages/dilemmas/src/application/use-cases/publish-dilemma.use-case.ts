import type { Dilemma } from '../../domain/entities/dilemma.ts';
import { DilemmaNotPublishableError } from '../../domain/errors/dilemma-not-publishable.error.ts';
import { DilemmaRejectedByFilterError } from '../errors/dilemma-rejected-by-filter.error.ts';
import { PublishingOnlyForAdultsError } from '../errors/publishing-only-for-adults.error.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { DilemmaReviewer } from '../ports/dilemma-reviewer.port.ts';
import type { DoubtfulDilemmas } from '../ports/doubtful-dilemmas.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';
import { ownDilemmaOf, takeDailyRequest } from '../private-dilemmas.ts';
import {
  ensureNotBlocked,
  isStricterThan,
  publishTranslations,
  reviewTranslations,
} from '../publishing.ts';

export interface PublishDilemmaInput {
  readonly identity: string;
  readonly dilemmaId: string;
  /** The language of the app of the player, which the reasons are written in. */
  readonly readerLanguage: string;
  readonly underEighteen: boolean;
}

export interface PublishDilemmaOutput {
  /** Public, in some games from now; or private until a person of the curation team decides. */
  readonly status: 'in-exploration' | 'in-review';
}

/**
 * A player publishes a private dilemma in the catalog: what the automatic filter rejects stays
 * private; what it approves enters the exploration, in every language it approves too; what it
 * finds doubtful, or is about someone in the group, waits for the curation team while its creator
 * still plays it.
 */
export class PublishDilemmaUseCase {
  readonly #repository: DilemmaRepository;
  readonly #reviewer: DilemmaReviewer;
  readonly #blockedCreators: BlockedCreators;
  readonly #doubtful: DoubtfulDilemmas;
  readonly #transaction: Transaction;
  readonly #clock: Clock;
  readonly #dailyRequests: DailyRequests;
  readonly #dailyLimit: number;

  /** `dailyLimit`: the saves each player may ask for each day (UTC): publishing counts as one. */
  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly reviewer: DilemmaReviewer;
    readonly blockedCreators: BlockedCreators;
    readonly doubtful: DoubtfulDilemmas;
    /** Only around what is kept: the filter answers before it starts. */
    readonly transaction: Transaction;
    readonly clock: Clock;
    readonly dailyRequests: DailyRequests;
    readonly dailyLimit: number;
  }) {
    this.#repository = ports.repository;
    this.#reviewer = ports.reviewer;
    this.#blockedCreators = ports.blockedCreators;
    this.#doubtful = ports.doubtful;
    this.#transaction = ports.transaction;
    this.#clock = ports.clock;
    this.#dailyRequests = ports.dailyRequests;
    this.#dailyLimit = ports.dailyLimit;
  }

  async execute({
    identity,
    dilemmaId,
    readerLanguage,
    underEighteen,
  }: PublishDilemmaInput): Promise<PublishDilemmaOutput> {
    await ensureNotBlocked(this.#blockedCreators, identity);
    const dilemma = await ownDilemmaOf(this.#repository, identity, dilemmaId);
    if (underEighteen) throw new PublishingOnlyForAdultsError();
    if (!dilemma.canBePublished()) throw new DilemmaNotPublishableError(dilemma.id);
    await takeDailyRequest(
      { dailyRequests: this.#dailyRequests, clock: this.#clock },
      identity,
      'save',
      this.#dailyLimit,
    );

    const review = await this.#reviewer.review({
      text: dilemma.text,
      options: dilemma.options.map(({ text }) => text),
      readerLanguage,
    });
    if (review.verdict === 'rejected') throw new DilemmaRejectedByFilterError(review.reasons);
    dilemma.publish(isStricterThan(review, dilemma) ? 'doubtful' : review.verdict);

    if (dilemma.publication === 'in-review') {
      await this.#transaction(async () => {
        await this.#repository.save(dilemma);
        await this.#doubtful.send({
          dilemmaId: dilemma.id,
          version: dilemma.version,
          purpose: 'publication',
          reasons: review.reasons.map(({ rule, facts }) => ({ rule, facts })),
          language: dilemma.language,
          identity,
          flaggedAt: this.#clock.now(),
        });
      });
      return { status: 'in-review' };
    }
    await this.#publishFamily(dilemma, identity);
    return { status: 'in-exploration' };
  }

  async #publishFamily(dilemma: Dilemma, identity: string): Promise<void> {
    const reviewed = await reviewTranslations(
      this.#reviewer,
      await this.#repository.findTranslationsOf(dilemma.id),
      dilemma,
    );
    await this.#transaction(async () => {
      await this.#repository.save(dilemma);
      await publishTranslations(dilemma, reviewed, {
        repository: this.#repository,
        doubtful: this.#doubtful,
        identity,
        at: this.#clock.now(),
      });
    });
  }
}
