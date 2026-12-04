import { InvalidPredictionError } from '../errors/invalid-prediction.error.ts';

/** The share of the world a player believes will choose an option, in percent. */
export interface PredictedShare {
  readonly optionId: string;
  readonly share: number;
}

/** Every share is a multiple of it, as in an anonymous room. */
export const SHARE_STEP = 5;

const WHOLE = 100;

/**
 * The share of the world a player believes will choose each option of a dilemma voted alone
 * (glossary, «Predicción del reparto»): multiples of 5 that add up to 100, by the position of each
 * option, which is the same in every translation.
 */
export class WorldPrediction {
  readonly #shares: readonly number[];

  constructor(shares: readonly number[]) {
    if (shares.length < 2) throw new InvalidPredictionError('has a share for each option');
    for (const share of shares) {
      if (!Number.isInteger(share) || share < 0 || share > WHOLE || share % SHARE_STEP !== 0) {
        throw new InvalidPredictionError(`has shares in steps of ${SHARE_STEP} %, not ${share}`);
      }
    }
    if (shares.reduce((sum, share) => sum + share, 0) !== WHOLE) {
      throw new InvalidPredictionError('adds up to 100 %');
    }
    this.#shares = [...shares];
  }

  /** From the shares of the options as read, by their ids, each option once. */
  static of(optionIds: readonly string[], predicted: readonly PredictedShare[]): WorldPrediction {
    if (
      predicted.length !== optionIds.length ||
      new Set(predicted.map(({ optionId }) => optionId)).size !== predicted.length
    ) {
      throw new InvalidPredictionError('has each option once');
    }
    return new WorldPrediction(
      optionIds.map((optionId) => {
        const found = predicted.find((share) => share.optionId === optionId);
        if (!found) throw new InvalidPredictionError(`has no option ${optionId}`);
        return found.share;
      }),
    );
  }

  /** The share of each option, by its position. */
  get shares(): readonly number[] {
    return [...this.#shares];
  }

  /** The shares with the ids of the options as read. */
  sharesOf(optionIds: readonly string[]): PredictedShare[] {
    return optionIds.map((optionId, position) => ({
      optionId,
      share: this.#shares[position] ?? 0,
    }));
  }
}
