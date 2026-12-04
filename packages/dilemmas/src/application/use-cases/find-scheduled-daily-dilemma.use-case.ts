import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import { scheduledOriginal } from '../daily-dilemma-of.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

export interface ScheduledDailyDilemmaOutput {
  /** The original, at its current version. */
  readonly dilemmaId: string;
  readonly version: number;
  readonly language: string;
  /** The ids of its options, in order. */
  readonly optionIds: readonly string[];
}

/** The daily dilemma of a day and ambience, as a league plays it; null if none is scheduled. */
export class FindScheduledDailyDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #schedule: DailySchedule;

  constructor(dilemmaRepository: DilemmaRepository, schedule: DailySchedule) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#schedule = schedule;
  }

  async execute({
    day,
    ambience,
  }: {
    readonly day: string;
    readonly ambience: DailyAmbience;
  }): Promise<ScheduledDailyDilemmaOutput | null> {
    const original = await scheduledOriginal(
      this.#dilemmaRepository,
      this.#schedule,
      day,
      ambience,
    );
    return original
      ? {
          dilemmaId: original.id,
          version: original.version,
          language: original.language,
          optionIds: original.options.map(({ id }) => id),
        }
      : null;
  }
}

/** The daily dilemma of a day and an ambience, if the team scheduled one. */
export type FindScheduledDailyDilemma = Pick<FindScheduledDailyDilemmaUseCase, 'execute'>;
