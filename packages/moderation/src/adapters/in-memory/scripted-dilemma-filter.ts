import type {
  DilemmaFilter,
  FilterClassification,
  FilteredDilemma,
  FilterResult,
} from '../../application/ports/dilemma-filter.port.ts';
import { DilemmaFilterUnavailableError } from '../../application/errors/dilemma-filter-unavailable.error.ts';

/**
 * What a test says the filter answers: the verdict, the reasons, what differs of the classification
 * and a word whose spelling it corrects in the text and the options.
 */
export type ScriptedResult = Partial<Omit<FilterResult, 'classification' | 'corrected'>> & {
  readonly classification?: Partial<FilterClassification>;
  readonly spelling?: { readonly from: string; readonly to: string };
};

/** A result the filter gives, with the spelling it corrects. */
type Scripted = FilterResult & { readonly spelling?: ScriptedResult['spelling'] };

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
 * Unavailable once a test says so.
 */
export class ScriptedDilemmaFilter implements DilemmaFilter {
  #next: Scripted[] = [];
  readonly #byWord = new Map<string, Scripted>();
  readonly reviewed: FilteredDilemma[] = [];
  #unavailable = false;

  /** From now on it cannot review any dilemma. */
  unavailable(): void {
    this.#unavailable = true;
  }

  /** What it says of the next dilemma it reviews. */
  next(result: ScriptedResult): void {
    this.#next.push(withDefaults(result));
  }

  /** From now on, what it says of every dilemma whose text or options have that word. */
  when(word: string, result: ScriptedResult): void {
    // The last one scripted wins when a dilemma has several of the words.
    this.#byWord.delete(word);
    this.#byWord.set(word, withDefaults(result));
  }

  async review(dilemma: FilteredDilemma): Promise<FilterResult> {
    if (this.#unavailable) throw new DilemmaFilterUnavailableError('scripted');
    this.reviewed.push(dilemma);
    const content = [dilemma.text, ...dilemma.options].join('\n');
    const { spelling, ...scripted }: Scripted =
      this.#next.shift() ??
      [...this.#byWord].findLast(([word]) => content.includes(word))?.[1] ??
      APPROVED_FOR_EVERYONE;
    const correct = (part: string) =>
      spelling ? part.replaceAll(spelling.from, spelling.to) : part;
    return {
      ...scripted,
      classification: {
        ...scripted.classification,
        language: scripted.classification.language || dilemma.readerLanguage,
      },
      ...(spelling && {
        corrected: { text: correct(dilemma.text), options: dilemma.options.map(correct) },
      }),
    };
  }
}

function withDefaults(result: ScriptedResult): Scripted {
  return {
    ...(result.spelling && { spelling: result.spelling }),
    verdict: result.verdict ?? 'approved',
    reasons: result.reasons ?? [],
    classification: {
      ...APPROVED_FOR_EVERYONE.classification,
      language: '',
      ...result.classification,
    },
  };
}
