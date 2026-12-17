import type {
  DilemmaFilter,
  FilterClassification,
  FilteredDilemma,
  SpellingCorrection,
} from '../ports/dilemma-filter.port.ts';
import type { FilterReason, FilterVerdict } from '../../domain/vos/filter-verdict.vo.ts';
import { TERMS_SECTION } from '../../domain/vos/filter-verdict.vo.ts';

/** The most tags a dilemma has. */
const MAXIMUM_TAGS = 5;

export type ReviewDilemmaInput = FilteredDilemma;

export interface ReviewDilemmaOutput {
  readonly verdict: FilterVerdict;
  /** Each reason with the section of the terms of use it applies; none when approved. */
  readonly reasons: readonly (FilterReason & { readonly termsSection: string })[];
  readonly classification: FilterClassification;
  /** What the filter corrected of its spelling; none when it corrected nothing. */
  readonly corrected: SpellingCorrection | null;
}

/**
 * The correction of the filter, if it changes anything and keeps the dilemma: as many options, and
 * the gap exactly where it was.
 */
function correctionOf(
  { text, options, gapMarker }: FilteredDilemma,
  corrected: SpellingCorrection | undefined,
): SpellingCorrection | null {
  if (!corrected || corrected.options.length !== options.length) return null;
  const before = [text, ...options];
  const after = [corrected.text, ...corrected.options].map((part) => part.trim());
  const gaps = (part: string) => part.split(gapMarker).length - 1;
  if (after.some((part, index) => part === '' || gaps(part) !== gaps(before[index]!))) return null;
  if (after.every((part, index) => part === before[index]!.trim())) return null;
  const [correctedText = '', ...correctedOptions] = after;
  return { text: correctedText, options: correctedOptions };
}

/**
 * How another context has the automatic filter review a dilemma of a player before it is saved:
 * whether it passes, why not, how it is classified and its spelling corrected. Moderation keeps
 * nothing of it.
 */
export interface ReviewDilemma {
  execute(input: ReviewDilemmaInput): Promise<ReviewDilemmaOutput>;
}

export class ReviewDilemmaUseCase implements ReviewDilemma {
  readonly #filter: DilemmaFilter;

  constructor(filter: DilemmaFilter) {
    this.#filter = filter;
  }

  async execute(input: ReviewDilemmaInput): Promise<ReviewDilemmaOutput> {
    const { verdict, reasons, classification, corrected } = await this.#filter.review(input);
    const tags = [...new Set(classification.tags.map((tag) => tag.trim().toLowerCase()))]
      .filter((tag) => tag !== '')
      .slice(0, MAXIMUM_TAGS);
    return {
      verdict,
      reasons:
        verdict === 'approved'
          ? []
          : reasons.map((reason) => ({ ...reason, termsSection: TERMS_SECTION })),
      classification: { ...classification, tags },
      corrected: correctionOf(input, corrected),
    };
  }
}
