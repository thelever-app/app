import type { Clock } from '../ports/clock.port.ts';
import type { ResearchRecords } from '../ports/research-records.port.ts';

/** How long a research record is kept at most, which the impact assessment sets. */
export const RESEARCH_RECORDS_KEPT_YEARS = 5;

/** Deletes the research records that entered the dataset 5 years ago or more. */
export class DeleteOldResearchRecordsUseCase {
  readonly #records: ResearchRecords;
  readonly #clock: Clock;

  constructor(records: ResearchRecords, clock: Clock) {
    this.#records = records;
    this.#clock = clock;
  }

  async execute(): Promise<{ readonly deleted: number }> {
    const limit = new Date(this.#clock.now());
    limit.setUTCFullYear(limit.getUTCFullYear() - RESEARCH_RECORDS_KEPT_YEARS);
    // Those of that same day too: none lasts a day over.
    limit.setUTCDate(limit.getUTCDate() + 1);
    return { deleted: await this.#records.deleteEnteredBefore(limit.toISOString().slice(0, 10)) };
  }
}
