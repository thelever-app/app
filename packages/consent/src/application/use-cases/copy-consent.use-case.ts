import { Acceptances } from '../../domain/entities/acceptances.ts';
import type { AcceptanceRepository } from '../ports/acceptance-repository.port.ts';
import type { AnalyticsObjectionRepository } from '../ports/analytics-objection-repository.port.ts';

/** How another context gives a new identity what another one accepted. */
export interface CopyConsent {
  execute(input: { from: string; to: string }): Promise<void>;
}

/**
 * A device signs out of an account and plays as a new identity, which keeps what the account
 * accepted, with its versions and dates, and its objection to product analytics.
 */
export class CopyConsentUseCase implements CopyConsent {
  readonly #acceptances: AcceptanceRepository;
  readonly #objections: AnalyticsObjectionRepository;

  constructor(acceptances: AcceptanceRepository, objections: AnalyticsObjectionRepository) {
    this.#acceptances = acceptances;
    this.#objections = objections;
  }

  async execute({ from, to }: { from: string; to: string }): Promise<void> {
    const { accepted } = (await this.#acceptances.findByIdentity(from)).toSnapshot();
    await this.#acceptances.save(Acceptances.fromSnapshot({ identity: to, accepted }));
    const objectedAt = await this.#objections.objectedAt(from);
    if (objectedAt) await this.#objections.object(to, objectedAt);
  }
}
