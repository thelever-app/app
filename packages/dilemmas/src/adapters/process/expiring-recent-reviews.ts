import type { Review } from '../../application/ports/dilemma-reviewer.port.ts';
import type { RecentReviews } from '../../application/ports/recent-reviews.port.ts';

/** How long the review of a preview is kept: enough to read it and save. */
const KEPT_FOR_MS = 30 * 60 * 1000;

/** At most how many reviews it keeps, the oldest dropped first. */
const MOST_KEPT = 5_000;

/**
 * The reviews of the previews in the memory of the process, for half an hour. Another instance of
 * the server does not have them: saving there reviews the dilemma again.
 */
export class ExpiringRecentReviews implements RecentReviews {
  readonly #reviews = new Map<string, { readonly review: Review; readonly at: number }>();
  readonly #now: () => number;

  constructor(now: () => number = Date.now) {
    this.#now = now;
  }

  find(identity: string, contentKey: string): Review | undefined {
    const key = JSON.stringify([identity, contentKey]);
    const kept = this.#reviews.get(key);
    if (!kept) return undefined;
    if (this.#now() - kept.at > KEPT_FOR_MS) {
      this.#reviews.delete(key);
      return undefined;
    }
    return kept.review;
  }

  keep(identity: string, contentKey: string, review: Review): void {
    const key = JSON.stringify([identity, contentKey]);
    this.#reviews.delete(key);
    this.#reviews.set(key, { review, at: this.#now() });
    while (this.#reviews.size > MOST_KEPT) {
      const oldest = this.#reviews.keys().next().value;
      if (oldest === undefined) break;
      this.#reviews.delete(oldest);
    }
  }
}
