import { type PredictedShare, WorldPrediction } from '../../domain/vos/world-prediction.vo.ts';
import { MINIMUM_WORLD_ANSWERS, WorldResult } from '../../domain/vos/world-result.vo.ts';
import { ballotOf } from '../ballot.ts';
import { openByLink, openToVoteAloneFromCatalog } from '../open-by-link.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

export interface GetWorldResultInput {
  /** The dilemma, by the public id of the link that opened it, in its language. */
  readonly publicId: string;
  /** The option the device voted, which it keeps and sends with its prediction; neither is kept here. */
  readonly optionId: string;
  /** The share of the world the device predicted for each option, by its id in the language of the link. */
  readonly prediction: readonly PredictedShare[];
  /** When the device voted it alone from the catalog, and whether its player is under 18, as the vote. */
  readonly fromCatalog?: { readonly underEighteen: boolean };
}

export type GetWorldResultOutput =
  | {
      /** Too few answers to show it, which says only how many there are and how many it needs. */
      readonly shown: false;
      readonly answers: number;
      readonly needed: number;
    }
  | {
      readonly shown: true;
      readonly answers: number;
      /** Each option of the language of the link, with its share in whole percentages that add up to 100. */
      readonly options: readonly { readonly optionId: string; readonly percentage: number }[];
      /** The share of the option the device voted, and the points of its prediction. */
      readonly yours: { readonly percentage: number; readonly points: number };
    };

/**
 * How the world voted the dilemma, its translations included, as published once a day, for the
 * device that voted it: without figures below 20 answers (MINIMUM_WORLD_ANSWERS). Only of a dilemma
 * it may vote alone, from a link of the public web or from the catalog.
 */
export class GetWorldResultUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;

  constructor(dilemmaRepository: DilemmaRepository, worldResults: WorldResultRepository) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#worldResults = worldResults;
  }

  async execute({
    publicId,
    optionId,
    prediction,
    fromCatalog,
  }: GetWorldResultInput): Promise<GetWorldResultOutput> {
    const dilemma = fromCatalog
      ? await openToVoteAloneFromCatalog(
          this.#dilemmaRepository,
          publicId,
          fromCatalog.underEighteen,
        )
      : await openByLink(this.#dilemmaRepository, publicId);
    const predicted = WorldPrediction.of(
      dilemma.options.map(({ id }) => id),
      prediction,
    );
    const { dilemmaId, version, position } = ballotOf(dilemma, optionId);
    const counts = await this.#worldResults.publishedCountsOf(dilemmaId, version);
    const result = new WorldResult(dilemma.options.map((_, at) => counts.get(at) ?? 0));
    if (!result.isShown) {
      return { shown: false, answers: result.answers, needed: MINIMUM_WORLD_ANSWERS };
    }
    const percentages = result.percentages();
    return {
      shown: true,
      answers: result.answers,
      options: dilemma.options.map(({ id }, at) => ({
        optionId: id,
        percentage: percentages[at]!,
      })),
      yours: {
        percentage: percentages[position]!,
        points: result.pointsOf(predicted),
      },
    };
  }
}
