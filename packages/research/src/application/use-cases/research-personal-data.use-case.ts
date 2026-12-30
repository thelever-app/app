import type { ResearchEvent } from '@thelever-app/events';
import type { ResearchRecords } from '../ports/research-records.port.ts';

/** The research records of a player, as the copy of their data shows them. */
export interface ExportResearchRecords {
  execute(researchIds: readonly string[]): Promise<readonly ResearchEvent[]>;
}

export class ExportResearchRecordsUseCase implements ExportResearchRecords {
  readonly #records: ResearchRecords;

  constructor(records: ResearchRecords) {
    this.#records = records;
  }

  async execute(researchIds: readonly string[]): Promise<readonly ResearchEvent[]> {
    if (researchIds.length === 0) return [];
    return (await this.#records.ofPlayer(researchIds)).map(({ event }) => event);
  }
}

/** Takes out of the dataset a player who withdrew the research consent or deleted their data. */
export interface DeleteResearchRecords {
  execute(researchId: string): Promise<void>;
}

export class DeleteResearchRecordsUseCase implements DeleteResearchRecords {
  readonly #records: ResearchRecords;

  constructor(records: ResearchRecords) {
    this.#records = records;
  }

  async execute(researchId: string): Promise<void> {
    await this.#records.deletePlayer(researchId);
  }
}
