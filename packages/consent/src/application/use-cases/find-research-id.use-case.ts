import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';

/** The research consent of an identity as it stands: its version and the id its records carry. */
export interface StandingResearchConsent {
  readonly researchId: string;
  readonly version: number;
}

/**
 * The research id of an identity, only while its research consent stands. It is what links the
 * dataset to a player, so only what enters the dataset or shows a player their own data asks for it.
 */
export interface FindResearchId {
  execute(identity: string): Promise<StandingResearchConsent | undefined>;
}

export class FindResearchIdUseCase implements FindResearchId {
  readonly #repository: ResearchConsentRepository;

  constructor(repository: ResearchConsentRepository) {
    this.#repository = repository;
  }

  async execute(identity: string): Promise<StandingResearchConsent | undefined> {
    const consent = await this.#repository.findByIdentity(identity);
    const version = consent.versionOf('research');
    const { researchId } = consent;
    return version === undefined || researchId === undefined ? undefined : { researchId, version };
  }
}

/** Every research id with records of an identity: the one in use and those still to delete. */
export interface ListResearchIds {
  execute(identity: string): Promise<readonly string[]>;
}

export class ListResearchIdsUseCase implements ListResearchIds {
  readonly #repository: ResearchConsentRepository;

  constructor(repository: ResearchConsentRepository) {
    this.#repository = repository;
  }

  async execute(identity: string): Promise<readonly string[]> {
    const { researchId, retiredResearchIds } = (
      await this.#repository.findByIdentity(identity)
    ).toSnapshot();
    const retired = retiredResearchIds.map(({ researchId: id }) => id);
    return researchId === null ? retired : [researchId, ...retired];
  }
}
