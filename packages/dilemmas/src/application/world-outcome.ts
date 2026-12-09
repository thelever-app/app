import type { Dilemma } from '../domain/entities/dilemma.ts';
import { WorldPrediction } from '../domain/vos/world-prediction.vo.ts';
import { MINIMUM_DAILY_WORLD_ANSWERS, WorldResult } from '../domain/vos/world-result.vo.ts';

export type WorldOutcome =
  | {
      /** Too few answers to show it, which says only how many there are and how many it needs. */
      readonly shown: false;
      readonly answers: number;
      readonly needed: number;
    }
  | {
      readonly shown: true;
      readonly answers: number;
      /** Each option of the language read, with its share in whole percentages that add up to 100. */
      readonly options: readonly { readonly optionId: string; readonly percentage: number }[];
      /** The share of the option voted, and the points of the prediction, if there was one. */
      readonly yours: { readonly percentage: number; readonly points: number | null };
    };

/**
 * How the world voted the daily dilemma, as read in one language, by the published answers to each
 * option of its version: without figures below MINIMUM_DAILY_WORLD_ANSWERS published answers, and
 * then with how many answered right now, so a vote shows at once in the count.
 */
export function worldOutcomeOf(
  dilemma: Dilemma,
  world: {
    /** The published answers to each option, by position. */
    readonly published: ReadonlyMap<number, number>;
    /** How many answered right now, published or not. */
    readonly answers: number;
  },
  position: number,
  /** The shares predicted for each option, by its position; null for a vote given in a league. */
  prediction: readonly number[] | null,
): WorldOutcome {
  const result = new WorldResult(dilemma.options.map((_, at) => world.published.get(at) ?? 0));
  if (!result.isShownFrom(MINIMUM_DAILY_WORLD_ANSWERS)) {
    return { shown: false, answers: world.answers, needed: MINIMUM_DAILY_WORLD_ANSWERS };
  }
  const percentages = result.percentages();
  return {
    shown: true,
    answers: result.answers,
    options: dilemma.options.map(({ id }, at) => ({ optionId: id, percentage: percentages[at]! })),
    yours: {
      percentage: percentages[position]!,
      // A prediction made on a former version with other options scores nothing.
      points:
        prediction === null || prediction.length !== dilemma.options.length
          ? null
          : result.pointsOf(new WorldPrediction(prediction)),
    },
  };
}
