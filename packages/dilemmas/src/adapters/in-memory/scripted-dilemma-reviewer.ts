import type {
  DilemmaReviewer,
  Review,
  ReviewClassification,
  ReviewedContent,
} from '../../application/ports/dilemma-reviewer.port.ts';
import { AutomaticFilterUnavailableError } from '../../application/errors/automatic-filter-unavailable.error.ts';

type ScriptedReview = Partial<Omit<Review, 'classification'>> & {
  readonly classification?: Partial<ReviewClassification>;
};

/**
 * The automatic filter as a test scripts it: what it says of the next dilemmas, or of those with a
 * word; approved for everyone, in the language of the player, if nothing is scripted. Unavailable
 * while a test says so.
 */
export class ScriptedDilemmaReviewer implements DilemmaReviewer {
  readonly #next: ScriptedReview[] = [];
  readonly #byWord = new Map<string, ScriptedReview>();
  readonly reviewed: ReviewedContent[] = [];
  #unavailable = false;

  next(review: ScriptedReview): void {
    this.#next.push(review);
  }

  when(word: string, review: ScriptedReview): void {
    this.#byWord.set(word, review);
  }

  /** From now on it cannot review, until `available` says otherwise. */
  unavailable(): void {
    this.#unavailable = true;
  }

  available(): void {
    this.#unavailable = false;
  }

  async review(content: ReviewedContent): Promise<Review> {
    if (this.#unavailable) throw new AutomaticFilterUnavailableError();
    this.reviewed.push(content);
    const all = [content.text, ...content.options].join('\n');
    const scripted =
      this.#next.shift() ?? [...this.#byWord].find(([word]) => all.includes(word))?.[1] ?? {};
    const verdict = scripted.verdict ?? 'approved';
    return {
      verdict,
      reasons: verdict === 'approved' ? [] : (scripted.reasons ?? []),
      classification: {
        category: 'honesty',
        tags: ['testtag'],
        language: content.readerLanguage,
        minimumAge: 16,
        compromising: false,
        scale: 'everyday',
        type: 'standard',
        fixedOrder: false,
        ...scripted.classification,
      },
      ...(scripted.corrected && { corrected: scripted.corrected }),
    };
  }
}
