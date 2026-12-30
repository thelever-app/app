import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';
import type { ResearchIds } from '../ports/research-ids.port.ts';
import type { CopyConsent } from './copy-consent.use-case.ts';

/**
 * A device signs out of an account and plays on as a new identity, which goes on with what the
 * account answered to the research question, so it is not asked again, with a research id of its
 * own. Signing out may be tried again after the new identity has answered: then it keeps what it
 * answered, so a consent it withdrew does not come back and no research id in use is lost. Not for a
 * device that signs in: the account takes over what the device answered instead.
 */
export class CopyResearchConsentUseCase implements CopyConsent {
  readonly #repository: ResearchConsentRepository;
  readonly #researchIds: ResearchIds;

  constructor(repository: ResearchConsentRepository, researchIds: ResearchIds) {
    this.#repository = repository;
    this.#researchIds = researchIds;
  }

  async execute({ from, to }: { from: string; to: string }): Promise<void> {
    if ((await this.#repository.findByIdentity(to)).isAnswered) return;
    const answered = await this.#repository.findByIdentity(from);
    await this.#repository.save(answered.copyFor(to, this.#researchIds.next()));
  }
}
