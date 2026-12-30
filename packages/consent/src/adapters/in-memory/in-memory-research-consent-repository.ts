import type { ResearchConsentRepository } from '../../application/ports/research-consent-repository.port.ts';
import {
  ResearchConsent,
  type ResearchConsentSnapshot,
} from '../../domain/entities/research-consent.ts';

/** Keeps the snapshots, so what it gives back is never the object that was saved. */
export class InMemoryResearchConsentRepository implements ResearchConsentRepository {
  readonly #snapshots = new Map<string, ResearchConsentSnapshot>();

  async findByIdentity(identity: string): Promise<ResearchConsent> {
    const snapshot = this.#snapshots.get(identity);
    return snapshot ? ResearchConsent.fromSnapshot(snapshot) : ResearchConsent.unanswered(identity);
  }

  async findIdentitiesWithRetiredResearchIds(): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .filter(({ retiredResearchIds }) => retiredResearchIds.length > 0)
      .map(({ identity }) => identity);
  }

  async save(consent: ResearchConsent): Promise<void> {
    this.#snapshots.set(consent.identity, consent.toSnapshot());
  }
}
