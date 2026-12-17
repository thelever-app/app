import type {
  DilemmaFilter,
  FilterClassification,
  FilteredDilemma,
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
}

/**
 * How another context has the automatic filter review a dilemma of a player before it is saved:
 * whether it passes, why not, and how it is classified. Moderation keeps nothing of it.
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
    const { verdict, reasons, classification } = await this.#filter.review(input);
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
    };
  }
}
