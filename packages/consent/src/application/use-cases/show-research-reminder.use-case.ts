import type { Clock } from '../../domain/ports/clock.port.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';

/**
 * The end of a game showed someone the reminder of the research consent: it is shown once, so
 * from now on it is not due. Seeing it answers nothing.
 */
export class ShowResearchReminderUseCase {
  readonly #repository: ResearchConsentRepository;
  readonly #clock: Clock;

  constructor(repository: ResearchConsentRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute(identity: string): Promise<void> {
    const consent = await this.#repository.findByIdentity(identity);
    consent.remind(this.#clock.now());
    await this.#repository.save(consent);
  }
}
