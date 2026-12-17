import type { ReviewReason } from '../ports/dilemma-reviewer.port.ts';

/** The automatic filter rejected a dilemma of a player: nothing of it is saved. */
export class DilemmaRejectedByFilterError extends Error {
  readonly reasons: readonly ReviewReason[];

  constructor(reasons: readonly ReviewReason[]) {
    super(
      `the automatic filter rejected the dilemma: ${reasons.map(({ rule }) => rule).join(', ')}`,
    );
    this.name = 'DilemmaRejectedByFilterError';
    this.reasons = reasons;
  }
}
