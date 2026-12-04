import { DAILY_AMBIENCES } from '../../domain/services/daily-dilemma.ts';
import { MINIMUM_NEW_ANSWERS } from '../../domain/vos/world-result.vo.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';
import { isTodaySomewhere } from '../daily-day.ts';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Publishes every hour the world result of the daily dilemmas of the days that are today
 * somewhere, so it shows while they are played: only with MINIMUM_NEW_ANSWERS new answers since
 * the last publication, so nobody can tell a vote by comparing two hours. The other dilemmas keep
 * their publication once a day.
 */
export class PublishDailyWorldResultsUseCase {
  readonly #schedule: DailySchedule;
  readonly #dilemmas: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;
  readonly #clock: Clock;

  constructor(
    schedule: DailySchedule,
    dilemmas: DilemmaRepository,
    worldResults: WorldResultRepository,
    clock: Clock,
  ) {
    this.#schedule = schedule;
    this.#dilemmas = dilemmas;
    this.#worldResults = worldResults;
    this.#clock = clock;
  }

  async execute(): Promise<void> {
    const now = this.#clock.now();
    const days = [-1, 0, 1]
      .map((offset) => new Date(now.getTime() + offset * MS_PER_DAY).toISOString().slice(0, 10))
      .filter((day) => isTodaySomewhere(day, now));
    const versions: { dilemmaId: string; version: number }[] = [];
    for (const day of days) {
      for (const ambience of DAILY_AMBIENCES) {
        const dilemmaId = await this.#schedule.find(day, ambience);
        const dilemma = dilemmaId && (await this.#dilemmas.findById(dilemmaId));
        if (dilemma) versions.push({ dilemmaId: dilemma.id, version: dilemma.version });
      }
    }
    await this.#worldResults.publish(MINIMUM_NEW_ANSWERS, versions);
  }
}
