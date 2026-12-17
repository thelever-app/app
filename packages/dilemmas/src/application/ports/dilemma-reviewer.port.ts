import type { Category } from '../../domain/vos/category.vo.ts';
import type { DilemmaType } from '../../domain/vos/dilemma-type.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import type { Scale } from '../../domain/vos/scale.vo.ts';

/** What the automatic filter reads of a dilemma of a player: never who wrote it. */
export interface ReviewedContent {
  readonly text: string;
  readonly options: readonly string[];
  /** The language its creator reads the reasons in. */
  readonly readerLanguage: string;
}

/** Why the filter did not approve a dilemma, as its creator reads it. */
export interface ReviewReason {
  /** Such as offensive-content or identifiable-real-person. */
  readonly rule: string;
  /** What the filter saw, in the language of its creator. */
  readonly facts: string;
  /** The section of the terms of use the rule applies. */
  readonly termsSection: string;
  /**
   * With the rule identifiable-real-person, the words that name the person, as the player wrote
   * them, so the app can offer the gap in their place. Only the player who wrote them reads it.
   */
  readonly named?: string;
}

/** How the app classified a dilemma of a player, which its creator does not choose. */
export interface ReviewClassification {
  readonly category: Category;
  readonly tags: readonly string[];
  /** The language it is written in. */
  readonly language: string;
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  readonly scale: Scale;
  readonly type: DilemmaType;
  readonly fixedOrder: boolean;
}

/**
 * The spelling correction of a dilemma of a player: its text and options with only their spelling,
 * accents, capital letters and punctuation corrected.
 */
export interface SpellingCorrection {
  readonly text: string;
  readonly options: readonly string[];
}

export interface Review {
  readonly verdict: 'approved' | 'doubtful' | 'rejected';
  /** None when approved. */
  readonly reasons: readonly ReviewReason[];
  readonly classification: ReviewClassification;
  /** What the filter corrected of its spelling; none when it corrected nothing. */
  readonly corrected?: SpellingCorrection;
}

/**
 * The automatic filter, which Moderation runs: whether a dilemma passes, how it is classified and
 * its spelling corrected.
 * AutomaticFilterUnavailableError when it cannot review now.
 */
export interface DilemmaReviewer {
  review(content: ReviewedContent): Promise<Review>;
}
