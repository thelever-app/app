import type { ResearchConsent } from '../../domain/entities/research-consent.ts';

/** Where what each identity answered to the research question is kept, with its research ids. */
export interface ResearchConsentRepository {
  /** What it answered; unanswered if it was never asked. */
  findByIdentity(identity: string): Promise<ResearchConsent>;
  /** Who has a research id retired, whose research records are still to delete. */
  findIdentitiesWithRetiredResearchIds(): Promise<readonly string[]>;
  save(consent: ResearchConsent): Promise<void>;
}
