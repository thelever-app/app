import type { AcceptanceRepository } from '../ports/acceptance-repository.port.ts';
import type { ConsentGrant } from '../../domain/entities/research-consent.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { DatasetConsent } from '../../domain/vos/dataset-consent.vo.ts';
import type { AnalyticsObjectionRepository } from '../ports/analytics-objection-repository.port.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';

/** What Consent keeps of a player, as the file they download shows it. */
export interface ConsentData {
  readonly documents: readonly {
    readonly document: string;
    readonly version: number;
    readonly acceptedAt: string;
    readonly withdrawnAt: string | null;
  }[];
  /** The research consent and the commercial licence consent, each if it was ever given. */
  readonly datasetConsents: readonly {
    readonly consent: DatasetConsent;
    readonly version: number;
    readonly givenAt: string;
    readonly withdrawnAt: string | null;
  }[];
  /** When they objected to product analytics, if they do. */
  readonly analyticsObjectedAt: string | null;
}

/**
 * The legal documents an identity accepted and the consents about the dataset it gave, with their
 * versions and dates, and its objection.
 */
export interface ExportConsentData {
  execute(identity: string): Promise<ConsentData | undefined>;
}

export class ExportConsentDataUseCase implements ExportConsentData {
  readonly #acceptances: AcceptanceRepository;
  readonly #objections: AnalyticsObjectionRepository;
  readonly #researchConsents: ResearchConsentRepository;

  constructor(
    acceptances: AcceptanceRepository,
    objections: AnalyticsObjectionRepository,
    researchConsents: ResearchConsentRepository,
  ) {
    this.#acceptances = acceptances;
    this.#objections = objections;
    this.#researchConsents = researchConsents;
  }

  async execute(identity: string): Promise<ConsentData | undefined> {
    const { accepted } = (await this.#acceptances.findByIdentity(identity)).toSnapshot();
    const objectedAt = await this.#objections.objectedAt(identity);
    const { research, commercialLicence } = (
      await this.#researchConsents.findByIdentity(identity)
    ).toSnapshot();
    const datasetConsents = [
      ...grantOf('research', research),
      ...grantOf('commercial-licence', commercialLicence),
    ];
    if (accepted.length === 0 && datasetConsents.length === 0 && !objectedAt) return undefined;
    return {
      documents: accepted.map(({ document, version, acceptedAt, withdrawnAt }) => ({
        document,
        version,
        acceptedAt: acceptedAt.toISOString(),
        withdrawnAt: withdrawnAt?.toISOString() ?? null,
      })),
      datasetConsents,
      analyticsObjectedAt: objectedAt?.toISOString() ?? null,
    };
  }
}

function grantOf(
  consent: DatasetConsent,
  grant: ConsentGrant | null,
): ConsentData['datasetConsents'] {
  if (!grant) return [];
  const { version, givenAt, withdrawnAt } = grant;
  return [
    {
      consent,
      version,
      givenAt: givenAt.toISOString(),
      withdrawnAt: withdrawnAt?.toISOString() ?? null,
    },
  ];
}

/**
 * Deleting the data of an identity keeps what it accepted and when, the minimal record of the
 * consent the law asks for (art. 7.1 GDPR), which the long retention job deletes after 3 years;
 * its objection goes, since nothing of it is counted any more. Its research consent is withdrawn,
 * which retires its research id so that its research records are deleted, and what it gave and
 * when stays as part of that record.
 */
export interface EraseConsentData {
  execute(identity: string): Promise<void>;
}

export class EraseConsentDataUseCase implements EraseConsentData {
  readonly #objections: AnalyticsObjectionRepository;
  readonly #researchConsents: ResearchConsentRepository;
  readonly #clock: Clock;

  constructor(
    objections: AnalyticsObjectionRepository,
    researchConsents: ResearchConsentRepository,
    clock: Clock,
  ) {
    this.#objections = objections;
    this.#researchConsents = researchConsents;
    this.#clock = clock;
  }

  async execute(identity: string): Promise<void> {
    await this.#objections.lift(identity);
    const consent = await this.#researchConsents.findByIdentity(identity);
    if (consent.versionOf('research') === undefined) return;
    consent.withdrawResearch(this.#clock.now());
    await this.#researchConsents.save(consent);
  }
}
