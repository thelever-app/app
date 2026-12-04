import { InvalidWorldCountError } from '../errors/invalid-world-count.error.ts';
import type { WorldPrediction } from './world-prediction.vo.ts';

/**
 * The new answers a version needs since its last publication to be published again: with fewer,
 * comparing two days could tell what one person voted.
 */
export const MINIMUM_NEW_ANSWERS = 5;

/** The answers from which the world result shows its figures: fewer would let anyone guess votes. */
export const MINIMUM_WORLD_ANSWERS = 20;

/**
 * The answers from which the world result of a daily dilemma shows its figures: fewer, as it is
 * published every hour with at least MINIMUM_NEW_ANSWERS new ones, so its day is not over first.
 */
export const MINIMUM_DAILY_WORLD_ANSWERS = 5;

/**
 * How the world voted a version of a dilemma, its translations included, as published once a day:
 * the answers to each option, by its position.
 */
export class WorldResult {
  readonly #counts: readonly number[];

  constructor(counts: readonly number[]) {
    for (const count of counts) {
      if (!Number.isInteger(count) || count < 0) throw new InvalidWorldCountError(count);
    }
    this.#counts = [...counts];
  }

  get answers(): number {
    return this.#counts.reduce((total, count) => total + count, 0);
  }

  /** Whether it has answers enough to show its figures. */
  get isShown(): boolean {
    return this.isShownFrom(MINIMUM_WORLD_ANSWERS);
  }

  /** Whether it has answers enough to show its figures, from that many. */
  isShownFrom(minimumAnswers: number): boolean {
    return this.answers >= minimumAnswers;
  }

  /**
   * The share of each option in whole percentages that add up to 100: each one rounded down, and
   * the points left to the largest remainders, the first option first on a tie.
   */
  percentages(): number[] {
    const answers = this.answers;
    if (answers === 0) return this.#counts.map(() => 0);
    const exact = this.#counts.map((count) => (count * 100) / answers);
    const shares = exact.map(Math.floor);
    const left = 100 - shares.reduce((total, share) => total + share, 0);
    const byRemainder = exact
      .map((share, position) => ({ position, remainder: share - Math.floor(share) }))
      .sort((a, b) => b.remainder - a.remainder || a.position - b.position);
    for (const { position } of byRemainder.slice(0, left)) shares[position]! += 1;
    return shares;
  }

  /**
   * The points of a prediction of the world against how it voted, as in an anonymous room:
   * 100 × (1 − ½ Σ |predicted − real|), with the real shares exact and only the points rounded.
   * 100 when it is right, 0 when it is the other way round.
   */
  pointsOf(prediction: WorldPrediction): number {
    const { shares } = prediction;
    if (shares.length !== this.#counts.length) {
      throw new RangeError(`the dilemma has ${this.#counts.length} options, not ${shares.length}`);
    }
    const answers = this.answers;
    if (answers === 0) return 0;
    // In hundredths of an answer, so the sum stays exact until the one division.
    const off = this.#counts.reduce(
      (total, count, position) => total + Math.abs((shares[position] ?? 0) * answers - 100 * count),
      0,
    );
    return Math.round(100 - off / (2 * answers));
  }
}
