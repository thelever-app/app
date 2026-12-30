import type { Clock } from '../../domain/ports/clock.port.ts';
import type { AnalyticsEvents } from '../ports/analytics-events.port.ts';
import type { AnalyticsObjectionRepository } from '../ports/analytics-objection-repository.port.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: the account objects to product analytics if either objected,
 * since the first time, and what the other recorded before is deleted, as objecting deletes it.
 * What each accepted stays with its own identity, which the account keeps as its own. The
 * research consent follows the account: one that was never asked goes on with what the device
 * answered, and one that answered keeps its answer, with the research ids of the device.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #objections: AnalyticsObjectionRepository;
  readonly #events: AnalyticsEvents;
  readonly #researchConsents: ResearchConsentRepository;
  readonly #clock: Clock;

  constructor(
    objections: AnalyticsObjectionRepository,
    events: AnalyticsEvents,
    researchConsents: ResearchConsentRepository,
    clock: Clock,
  ) {
    this.#objections = objections;
    this.#events = events;
    this.#researchConsents = researchConsents;
    this.#clock = clock;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    await this.#mergeResearchConsent(from, into);
    const fromObjectedAt = await this.#objections.objectedAt(from);
    const intoObjectedAt = await this.#objections.objectedAt(into);
    if (!fromObjectedAt && !intoObjectedAt) return;
    if (fromObjectedAt) {
      await this.#objections.object(into, fromObjectedAt);
      await this.#objections.lift(from);
    }
    if (!fromObjectedAt) await this.#events.erase(from);
    if (!intoObjectedAt) await this.#events.erase(into);
  }

  async #mergeResearchConsent(from: string, into: string): Promise<void> {
    const ofTheDevice = await this.#researchConsents.findByIdentity(from);
    const ofTheAccount = await this.#researchConsents.findByIdentity(into);
    ofTheAccount.takeOver(ofTheDevice, this.#clock.now());
    await this.#researchConsents.save(ofTheAccount);
    await this.#researchConsents.save(ofTheDevice);
  }
}
