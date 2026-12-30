/** The research dataset, as far as Consent goes: it takes out of it who withdrew the consent. */
export interface ResearchDataset {
  /** Deletes the research records that carry that research id. With none, it does nothing. */
  takeOut(researchId: string): Promise<void>;
}
