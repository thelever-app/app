import type {
  DilemmaFilter,
  FilterClassification,
  FilteredDilemma,
  FilterResult,
} from '../../application/ports/dilemma-filter.port.ts';

/** What a test says the filter answers: the verdict, the reasons and what differs of the classification. */
export type ScriptedResult = Partial<Omit<FilterResult, 'classification'>> & {
  readonly classification?: Partial<FilterClassification>;
};

/** What the filter says of a dilemma unless a test scripts otherwise: approved, for everyone. */
export const APPROVED_FOR_EVERYONE: FilterResult = {
  verdict: 'approved',
  reasons: [],
  classification: {
    category: 'honesty',
    tags: ['testtag'],
    language: 'es',
    minimumAge: 16,
    compromising: false,
    scale: 'everyday',
    type: 'standard',
    fixedOrder: false,
  },
};

/**
 * The automatic filter, as a test scripts it: what it says of the next dilemmas it reviews, or of
 * those whose text has a word. Classifies each in the language it is told unless scripted.
 */
export class ScriptedDilemmaFilter implements DilemmaFilter {
  #next: FilterResult[] = [];
  readonly #byWord = new Map<string, FilterResult>();
  readonly reviewed: FilteredDilemma[] = [];

  /** What it says of the next dilemma it reviews. */
  next(result: ScriptedResult): void {
    this.#next.push(withDefaults(result));
  }

  /** What it says of every dilemma whose text or options have that word. */
  when(word: string, result: ScriptedResult): void {
    this.#byWord.set(word, withDefaults(result));
  }

  async review(dilemma: FilteredDilemma): Promise<FilterResult> {
    this.reviewed.push(dilemma);
    const content = [dilemma.text, ...dilemma.options].join('\n');
    const scripted =
      this.#next.shift() ??
      [...this.#byWord].find(([word]) => content.includes(word))?.[1] ??
      APPROVED_FOR_EVERYONE;
    return {
      ...scripted,
      classification: {
        ...scripted.classification,
        language: scripted.classification.language || dilemma.readerLanguage,
      },
    };
  }
}

function withDefaults(result: ScriptedResult): FilterResult {
  return {
    verdict: result.verdict ?? 'approved',
    reasons: result.reasons ?? [],
    classification: {
      ...APPROVED_FOR_EVERYONE.classification,
      language: '',
      ...result.classification,
    },
  };
}
