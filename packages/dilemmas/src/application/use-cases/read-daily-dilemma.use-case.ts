import type { Category } from '../../domain/vos/category.vo.ts';
import { inLanguage } from '../daily-dilemma-of.ts';
import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

export interface DailyDilemmaReading {
  readonly name?: string;
  readonly category: Category;
  readonly language: string;
  readonly text: string;
  /** In the language read, each with the id of the option of the original it translates. */
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
}

/**
 * A daily dilemma as a league shows it, in the language of the device, with the ids of the options
 * of the original, which the league plays. The world result is seen apart, from the home.
 */
export class ReadDailyDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;

  constructor(dilemmaRepository: DilemmaRepository) {
    this.#dilemmaRepository = dilemmaRepository;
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
    return {
      ...(read.name !== undefined && { name: read.name }),
      category: read.category,
      language: read.language,
      text: read.text,
      options: original.options.map(({ id }, at) => ({
        optionId: id,
        text: read.options[at]?.text ?? original.options[at]!.text,
      })),
    };
  }
}

/** A daily dilemma in a language, as a league shows it. */
export type ReadDailyDilemma = Pick<ReadDailyDilemmaUseCase, 'execute'>;
