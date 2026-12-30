import type { ResearchDataset } from '@thelever-app/consent';
import type { DeleteResearchRecords } from '@thelever-app/research/published';

/** The dataset Consent takes players out of is the one Research keeps. */
export class ResearchDatasetInResearch implements ResearchDataset {
  readonly #deleteResearchRecords: DeleteResearchRecords;

  constructor(deleteResearchRecords: DeleteResearchRecords) {
    this.#deleteResearchRecords = deleteResearchRecords;
  }

  async takeOut(researchId: string): Promise<void> {
    await this.#deleteResearchRecords.execute(researchId);
  }
}
