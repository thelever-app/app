import type {
  DilemmaReviewer,
  ReviewClassification,
  ReviewReason,
} from '../ports/dilemma-reviewer.port.ts';
import type { RecentReviews } from '../ports/recent-reviews.port.ts';
import { reviewOf } from '../private-dilemmas.ts';

export interface PreviewDilemmaInput {
  readonly identity: string;
  readonly text: string;
  readonly options: readonly string[];
  /** The language of the app of the player, which the reasons are written in. */
  readonly readerLanguage: string;
  readonly underEighteen: boolean;
}

export interface PreviewDilemmaOutput {
  readonly verdict: 'approved' | 'doubtful' | 'rejected';
  readonly reasons: readonly ReviewReason[];
  readonly classification: ReviewClassification;
  /** Whether the app classified it for adults only and the player is under 18: it cannot be saved. */
  readonly adultsOnlyForAMinor: boolean;
}

/**
 * The preview of a dilemma a player writes, before saving it: the automatic filter reviews it and
 * classifies it, and saving it then keeps what the preview showed.
 */
export class PreviewDilemmaUseCase {
  readonly #reviewer: DilemmaReviewer;
  readonly #recentReviews: RecentReviews;

  constructor(reviewer: DilemmaReviewer, recentReviews: RecentReviews) {
    this.#reviewer = reviewer;
    this.#recentReviews = recentReviews;
  }

  async execute({
    identity,
    text,
    options,
    readerLanguage,
    underEighteen,
  }: PreviewDilemmaInput): Promise<PreviewDilemmaOutput> {
    const review = await reviewOf(
      { reviewer: this.#reviewer, recentReviews: this.#recentReviews },
      identity,
      { text, options, readerLanguage },
    );
    return {
      ...review,
      adultsOnlyForAMinor: underEighteen && review.classification.minimumAge === 18,
    };
  }
}
