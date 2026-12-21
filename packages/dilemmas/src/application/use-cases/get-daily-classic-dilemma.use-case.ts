import { inLanguage, scheduledOriginal } from '../daily-dilemma-of.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

export interface DailyClassicDilemmaOutput {
  /** The language it is read in: the one asked, or the original's if it has no translation. */
  readonly language: string;
  readonly text: string;
  /** In the language read, in the order of the catalog. */
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
}

/**
 * The classic daily dilemma of a day, in a language, as anyone can see it without playing: its
 * text and its options, without any vote nor the world result. Null on a day with no classic
 * dilemma scheduled. Any day: the public web publishes those of the days around today, ahead of
 * the time zones that have not reached them yet.
 */
export class GetDailyClassicDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #schedule: DailySchedule;

  constructor(dilemmaRepository: DilemmaRepository, schedule: DailySchedule) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#schedule = schedule;
  }

  async execute({
    day,
    language,
  }: {
    readonly day: string;
    readonly language: string;
  }): Promise<DailyClassicDilemmaOutput | null> {
    const original = await scheduledOriginal(
      this.#dilemmaRepository,
      this.#schedule,
      day,
      'classic',
    );
    if (!original) return null;
    const read = await inLanguage(this.#dilemmaRepository, original, language);
    return {
      language: read.language,
      text: read.text,
      options: read.options.map(({ id, text }) => ({ optionId: id, text })),
    };
  }
}
