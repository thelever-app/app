/**
 * @thelever-app/evals
 *
 * Evals for moderation and translation: reference sets, metrics and thresholds.
 */
export { FILTER_CASES, type FilterCase } from './dilemma-filter/filter-cases.ts';
export {
  evaluateFilter,
  type FilterCaseResult,
  type FilterContext,
  type FilterEvaluation,
  formatFilterEvaluation,
} from './dilemma-filter/evaluate-filter.ts';
