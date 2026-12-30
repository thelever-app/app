import type { ResearchConsent } from '../domain/entities/research-consent.ts';
import type { DatasetConsentVersions } from '../domain/vos/dataset-consent.vo.ts';

/** What the rest of the app reads of what an identity answered to the research question. */
export interface ResearchConsentView {
  /** The version of the research consent it gave last and has not withdrawn. */
  readonly researchVersion: number | undefined;
  /** The version of the commercial licence consent it gave last and has not withdrawn. */
  readonly commercialLicenceVersion: number | undefined;
  /** Whether it answered the research question, so it is not asked again. */
  readonly answered: boolean;
  /** Whether the reminder is still to show. */
  readonly reminderDue: boolean;
  /** The version of each text the app has to show. */
  readonly current: DatasetConsentVersions;
}

export function researchConsentViewOf(
  consent: ResearchConsent,
  current: DatasetConsentVersions,
): ResearchConsentView {
  return {
    researchVersion: consent.versionOf('research'),
    commercialLicenceVersion: consent.versionOf('commercial-licence'),
    answered: consent.isAnswered,
    reminderDue: consent.isReminderDue,
    current,
  };
}
