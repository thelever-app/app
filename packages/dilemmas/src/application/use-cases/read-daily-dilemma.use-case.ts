import type { Category } from '../../domain/vos/category.vo.ts';
import { MINIMUM_DAILY_WORLD_ANSWERS, WorldResult } from '../../domain/vos/world-result.vo.ts';
import { inLanguage } from '../daily-dilemma-of.ts';
import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

export interface DailyDilemmaReading {
  readonly name?: string;
  readonly category: Category;
  readonly language: string;
  readonly text: string;
  /** In the language read, each with the id of the option of the original it translates. */
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
  /** How the world voted it, by the ids of the options of the original; without figures below 20 answers. */
  readonly world:
    | { readonly shown: false; readonly answers: number; readonly needed: number }
    | {
        readonly shown: true;
        readonly answers: number;
        readonly options: readonly { readonly optionId: string; readonly percentage: number }[];
      };
}

/**
 * A daily dilemma as a league shows it, in the language of the device, with the ids of the options
 * of the original, which the league plays, and how the world voted it as last published.
 */
export class ReadDailyDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;

  constructor(dilemmaRepository: DilemmaRepository, worldResults: WorldResultRepository) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#worldResults = worldResults;
  }

  async execute({
    dilemmaId,
    version,
    language,
  }: {
    readonly dilemmaId: string;
    readonly version: number;
    readonly language: string;
  }): Promise<DailyDilemmaReading> {
    const original = await this.#dilemmaRepository.findVersion(dilemmaId, version);
    if (!original) throw new DilemmaNotFoundError(dilemmaId);
    const read = await inLanguage(this.#dilemmaRepository, original, language);
    const counts = await this.#worldResults.publishedCountsOf(dilemmaId, version);
    const result = new WorldResult(original.options.map((_, at) => counts.get(at) ?? 0));
    const percentages = result.percentages();
    return {
      ...(read.name !== undefined && { name: read.name }),
      category: read.category,
      language: read.language,
      text: read.text,
      options: original.options.map(({ id }, at) => ({
        optionId: id,
        text: read.options[at]?.text ?? original.options[at]!.text,
      })),
      world: result.isShownFrom(MINIMUM_DAILY_WORLD_ANSWERS)
        ? {
            shown: true,
            answers: result.answers,
            options: original.options.map(({ id }, at) => ({
              optionId: id,
              percentage: percentages[at]!,
            })),
          }
        : { shown: false, answers: result.answers, needed: MINIMUM_DAILY_WORLD_ANSWERS },
    };
  }
}

/** A daily dilemma in a language, with how the world voted it. */
export type ReadDailyDilemma = Pick<ReadDailyDilemmaUseCase, 'execute'>;
