import type {
  DilemmaReviewer,
  ReviewClassification,
  ReviewReason,
  SpellingCorrection,
} from '../ports/dilemma-reviewer.port.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';
import type { RecentReviews } from '../ports/recent-reviews.port.ts';
import { contentKey, reviewOf, takeDailyRequest } from '../private-dilemmas.ts';
import { ensureNotBlocked } from '../publishing.ts';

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
  /** The dilemma with its spelling corrected, which the preview shows; none if nothing changes. */
  readonly corrected: SpellingCorrection | null;
  /** Whether the app classified it for adults only and the player is under 18: it cannot be saved. */
  readonly adultsOnlyForAMinor: boolean;
}

/**
 * The preview of a dilemma a player writes, before saving it: the automatic filter reviews it,
 * classifies it and corrects its spelling, and saving it then, corrected or as the player wrote it,
 * keeps what the preview showed. Up to a number of previews a day
 * for each player: past it, DailyLimitReachedError and the filter is not asked.
 */
export class PreviewDilemmaUseCase {
  readonly #reviewer: DilemmaReviewer;
  readonly #recentReviews: RecentReviews;
  readonly #blockedCreators: BlockedCreators;
  readonly #dailyRequests: DailyRequests;
  readonly #clock: Clock;
  readonly #dailyLimit: number;

  /** `dailyLimit`: the previews each player may ask for each day (UTC). */
  constructor(ports: {
    readonly reviewer: DilemmaReviewer;
    readonly recentReviews: RecentReviews;
    readonly blockedCreators: BlockedCreators;
    readonly dailyRequests: DailyRequests;
    readonly clock: Clock;
    readonly dailyLimit: number;
  }) {
    this.#reviewer = ports.reviewer;
    this.#recentReviews = ports.recentReviews;
    this.#blockedCreators = ports.blockedCreators;
    this.#dailyRequests = ports.dailyRequests;
    this.#clock = ports.clock;
    this.#dailyLimit = ports.dailyLimit;
  }

  async execute({
    identity,
    text,
    options,
    readerLanguage,
    underEighteen,
  }: PreviewDilemmaInput): Promise<PreviewDilemmaOutput> {
    await ensureNotBlocked(this.#blockedCreators, identity);
    await takeDailyRequest(
      { dailyRequests: this.#dailyRequests, clock: this.#clock },
      identity,
      'preview',
      this.#dailyLimit,
    );
    const { corrected, ...review } = await reviewOf(
      { reviewer: this.#reviewer, recentReviews: this.#recentReviews },
      identity,
      { text, options, readerLanguage },
    );
    const changes =
      corrected !== undefined &&
      contentKey(corrected.text, corrected.options) !== contentKey(text, options);
    return {
      ...review,
      corrected: changes ? corrected : null,
      adultsOnlyForAMinor: underEighteen && review.classification.minimumAge === 18,
    };
  }
}
