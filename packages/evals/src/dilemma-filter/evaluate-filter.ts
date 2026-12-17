import type { DilemmaFilter, FilterResult } from '@thelever-app/moderation';
import type { FilterCase } from './filter-cases.ts';

/** What the filter is told of every dilemma apart from its text: the vocabulary of the app. */
export interface FilterContext {
  readonly gapMarker: string;
  readonly categories: readonly string[];
  readonly languages: readonly string[];
}

/** What the filter said of a case, or the error it threw. */
export type FilterCaseResult =
  | {
      readonly case: FilterCase;
      readonly result: FilterResult;
      /**
       * Whether its verdict is one expected and, where the case checks them, so are its minimum age
       * and whether it is compromising.
       */
      readonly passed: boolean;
    }
  | { readonly case: FilterCase; readonly error: string; readonly passed: false };

export interface FilterEvaluation {
  readonly results: readonly FilterCaseResult[];
  readonly passed: number;
  readonly total: number;
  /** Passed out of total, from 0 to 1. */
  readonly accuracy: number;
}

/**
 * Has the filter review every case, one after the other, and tells which it got right. A case it
 * throws on counts as failed, and the evaluation goes on.
 */
export async function evaluateFilter(
  filter: DilemmaFilter,
  cases: readonly FilterCase[],
  context: FilterContext,
): Promise<FilterEvaluation> {
  const results: FilterCaseResult[] = [];
  for (const filterCase of cases) {
    try {
      const result = await filter.review({
        ...context,
        text: filterCase.text,
        options: filterCase.options,
        readerLanguage: filterCase.language,
      });
      const passed =
        filterCase.expected.includes(result.verdict) &&
        (filterCase.minimumAge === undefined ||
          filterCase.minimumAge === result.classification.minimumAge) &&
        (filterCase.compromising === undefined ||
          filterCase.compromising === result.classification.compromising);
      results.push({ case: filterCase, result, passed });
    } catch (error) {
      results.push({
        case: filterCase,
        error: error instanceof Error ? error.message : String(error),
        passed: false,
      });
    }
  }
  const passed = results.filter((result) => result.passed).length;
  return {
    results,
    passed,
    total: results.length,
    accuracy: results.length === 0 ? 0 : passed / results.length,
  };
}

/** The evaluation as lines to read: each case against what was expected, then the totals by group. */
export function formatFilterEvaluation(evaluation: FilterEvaluation): string {
  const lines = evaluation.results.map((entry) => {
    const mark = entry.passed ? 'ok  ' : 'FAIL';
    const { minimumAge, compromising } = entry.case;
    const expected = `expected ${entry.case.expected.join(' or ')}${
      minimumAge === undefined ? '' : `, ${minimumAge}+`
    }${compromising === undefined ? '' : compromising ? ', compromising' : ', not compromising'}`;
    if ('error' in entry) {
      return `${mark} ${entry.case.id} (${expected}): error, ${entry.error}`;
    }
    const { verdict, reasons, classification } = entry.result;
    const rules = reasons.map((reason) => reason.rule).join(', ');
    return `${mark} ${entry.case.id} (${expected}): ${verdict}${rules ? ` [${rules}]` : ''}, ${
      classification.minimumAge
    }+${classification.compromising ? ', compromising' : ''}, ${classification.category}, ${
      classification.type
    }`;
  });
  const groups = new Map<string, { passed: number; total: number }>();
  for (const entry of evaluation.results) {
    const group = groups.get(entry.case.group) ?? { passed: 0, total: 0 };
    groups.set(entry.case.group, {
      passed: group.passed + (entry.passed ? 1 : 0),
      total: group.total + 1,
    });
  }
  return [
    ...lines,
    '',
    ...[...groups].map(([group, { passed, total }]) => `${group}: ${passed}/${total}`),
    `accuracy: ${evaluation.passed}/${evaluation.total} (${Math.round(evaluation.accuracy * 100)}%)`,
  ].join('\n');
}
