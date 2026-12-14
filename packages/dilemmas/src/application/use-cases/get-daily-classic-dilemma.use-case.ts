import { inLanguage, scheduledOriginal, today } from '../daily-dilemma-of.ts';
import type { Clock } from '../ports/clock.port.ts';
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
 * The classic daily dilemma of the day of a device, in its language, as anyone can see it without
 * playing: its text and its options, without any vote nor the world result. Null on a day with no
 * classic dilemma scheduled.
 */
export class GetDailyClassicDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #schedule: DailySchedule;
  readonly #clock: Clock;

  constructor(dilemmaRepository: DilemmaRepository, schedule: DailySchedule, clock: Clock) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#schedule = schedule;
    this.#clock = clock;
  }

  async execute({
    day,
    language,
  }: {
    /** The day of the device, in its time zone: it must be today somewhere. */
    readonly day: string;
    readonly language: string;
  }): Promise<DailyClassicDilemmaOutput | null> {
    today(day, this.#clock);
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
