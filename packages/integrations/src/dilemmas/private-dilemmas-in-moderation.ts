import {
  AutomaticFilterUnavailableError,
  CATEGORIES,
  type DilemmaReviewer,
  type DoubtfulDilemmas,
  type DoubtfulVersion,
  GAP_MARKER,
  type ReportedDilemmas,
  type Review,
  type ReviewedContent,
} from '@thelever-app/dilemmas';
import {
  type AnyDilemmaReported,
  DilemmaFilterUnavailableError,
  type FilterRule,
  type Language as ModerationLanguage,
  type ReceiveDoubtfulDilemma,
  type ReviewDilemma,
} from '@thelever-app/moderation/published';

/**
 * The anticorruption layer between Dilemmas and Moderation for the private dilemmas of players:
 * the automatic filter Moderation runs, what Moderation receives of a doubtful version, and whether
 * anyone ever reported a dilemma.
 */
export class ModerationDilemmaReviewer implements DilemmaReviewer {
  readonly #reviewDilemma: ReviewDilemma;
  readonly #languages: readonly string[];

  /** `languages`: those a dilemma of a player may be written in, every language of the app. */
  constructor(reviewDilemma: ReviewDilemma, languages: readonly string[]) {
    this.#reviewDilemma = reviewDilemma;
    this.#languages = languages;
  }

  async review({ text, options, readerLanguage }: ReviewedContent): Promise<Review> {
    const { verdict, reasons, classification, corrected } = await this.#reviewDilemma
      .execute({
        text,
        options,
        gapMarker: GAP_MARKER,
        categories: CATEGORIES,
        languages: this.#languages,
        readerLanguage,
      })
      .catch((error: unknown) => {
        if (error instanceof DilemmaFilterUnavailableError) {
          throw new AutomaticFilterUnavailableError({ cause: error });
        }
        throw error;
      });
    const category = CATEGORIES.find((known) => known === classification.category);
    // The filter was offered only these: anything else is a filter that broke its contract.
    if (!category) {
      throw new Error(`the filter gave the unknown category ${classification.category}`);
    }
    return {
      verdict,
      reasons: reasons.map(({ rule, facts, termsSection, named }) => ({
        rule,
        facts,
        termsSection,
        ...(named === undefined ? {} : { named }),
      })),
      classification: { ...classification, category },
      ...(corrected && { corrected }),
    };
  }
}

export class ModerationDoubtfulDilemmas implements DoubtfulDilemmas {
  readonly #receiveDoubtfulDilemma: ReceiveDoubtfulDilemma;

  constructor(receiveDoubtfulDilemma: ReceiveDoubtfulDilemma) {
    this.#receiveDoubtfulDilemma = receiveDoubtfulDilemma;
  }

  async send({ reasons, language, ...version }: DoubtfulVersion): Promise<void> {
    await this.#receiveDoubtfulDilemma.execute({
      ...version,
      // Moderation checks both: they come from its own filter.
      reasons: reasons.map(({ rule, facts }) => ({ rule: rule as FilterRule, facts })),
      language: language as ModerationLanguage,
    });
  }
}

export class ModerationReportedDilemmas implements ReportedDilemmas {
  readonly #anyDilemmaReported: AnyDilemmaReported;

  constructor(anyDilemmaReported: AnyDilemmaReported) {
    this.#anyDilemmaReported = anyDilemmaReported;
  }

  async anyReported(dilemmaIds: readonly string[]): Promise<boolean> {
    return this.#anyDilemmaReported.execute(dilemmaIds);
  }
}
