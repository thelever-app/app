import type { DatasetConsent } from '../../domain/vos/dataset-consent.vo.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';

export interface WithdrawDatasetConsentAgainInput {
  readonly identity: string;
  readonly consent: DatasetConsent;
  /** When they withdrew it, which is when it counts as withdrawn. */
  readonly withdrawnAt: Date;
}

/** Withdraws again a consent about the dataset that a restored backup brought back. */
export interface WithdrawDatasetConsentAgain {
  execute(input: WithdrawDatasetConsentAgainInput): Promise<void>;
}

/**
 * A backup from before an identity withdrew the research consent or the commercial licence consent
 * was restored: it is withdrawn again, as it was then. One given after that, or already withdrawn,
 * stays as it is.
 */
export class WithdrawDatasetConsentAgainUseCase implements WithdrawDatasetConsentAgain {
  readonly #repository: ResearchConsentRepository;

  constructor(repository: ResearchConsentRepository) {
    this.#repository = repository;
  }

  async execute({
    identity,
    consent: kind,
    withdrawnAt,
  }: WithdrawDatasetConsentAgainInput): Promise<void> {
    const consent = await this.#repository.findByIdentity(identity);
    const { research, commercialLicence } = consent.toSnapshot();
    const grant = kind === 'research' ? research : commercialLicence;
    if (!grant || grant.withdrawnAt || grant.givenAt > withdrawnAt) return;
    if (kind === 'research') consent.withdrawResearch(withdrawnAt);
    else consent.withdrawCommercialLicence(withdrawnAt);
    await this.#repository.save(consent);
  }
}
