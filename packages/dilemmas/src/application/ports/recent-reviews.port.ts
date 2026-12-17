import type { Review } from './dilemma-reviewer.port.ts';

/**
 * The reviews of the previews a player just saw, for a while: saving what the preview showed reuses
 * its review instead of asking the filter again, so what is saved is what the player saw. Without
 * it, saving reviews the dilemma again.
 */
export interface RecentReviews {
  find(identity: string, contentKey: string): Review | undefined;
  keep(identity: string, contentKey: string, review: Review): void;
}
