import type { DatasetConsentVersions } from '../../domain/vos/dataset-consent.vo.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';
import { type ResearchConsentView, researchConsentViewOf } from '../research-consent-view.ts';

/** What an identity answered to the research question, and whether it is still to ask. */
export interface GetResearchConsent {
  execute(identity: string): Promise<ResearchConsentView>;
}

export class GetResearchConsentUseCase implements GetResearchConsent {
  readonly #repository: ResearchConsentRepository;
  readonly #current: DatasetConsentVersions;

  constructor(repository: ResearchConsentRepository, current: DatasetConsentVersions) {
    this.#repository = repository;
    this.#current = current;
  }

  async execute(identity: string): Promise<ResearchConsentView> {
    return researchConsentViewOf(await this.#repository.findByIdentity(identity), this.#current);
  }
}
