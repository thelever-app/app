import type { FilterReason, FilterVerdict } from '../../domain/vos/filter-verdict.vo.ts';

/** What the filter reads of a dilemma: only its text, never who wrote it. */
export interface FilteredDilemma {
  readonly text: string;
  readonly options: readonly string[];
  /** How the text marks the gap "someone in the group", if it has it. */
  readonly gapMarker: string;
  /** The categories the dilemma may be classified in. */
  readonly categories: readonly string[];
  /** The languages it may be written in. */
  readonly languages: readonly string[];
  /** The language the reasons are written in for its creator. */
  readonly readerLanguage: string;
}

/** How the filter classifies a dilemma, which its creator does not choose. */
export interface FilterClassification {
  readonly category: string;
  /** At most 5. */
  readonly tags: readonly string[];
  readonly language: string;
  readonly minimumAge: 16 | 18;
  readonly compromising: boolean;
  readonly scale: 'everyday' | 'medium' | 'extreme';
  /** Standard dilemma, game theory, or would you rather. */
  readonly type: 'standard' | 'game-theory' | 'would-you-rather';
  /** Whether its options make a scale, which every player sees in their order. */
  readonly fixedOrder: boolean;
}

/** The text and the options of a dilemma, as the filter corrected their spelling. */
export interface SpellingCorrection {
  readonly text: string;
  readonly options: readonly string[];
}

export interface FilterResult {
  readonly verdict: FilterVerdict;
  /** None when it approves. */
  readonly reasons: readonly FilterReason[];
  readonly classification: FilterClassification;
  /**
   * The spelling correction (glossary): only spelling, accents, capital letters and punctuation,
   * never words, style or register. None if the filter gives none.
   */
  readonly corrected?: SpellingCorrection | undefined;
}

/**
 * The automatic filter (glossary): checks a dilemma of a player against the rules, stricter when
 * it has the gap "someone in the group", and classifies it. A provider that does not train on it
 * nor keeps it long. DilemmaFilterUnavailableError when it cannot review now.
 */
export interface DilemmaFilter {
  review(dilemma: FilteredDilemma): Promise<FilterResult>;
}
