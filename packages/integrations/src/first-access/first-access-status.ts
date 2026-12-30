import type {
  ConsentView,
  DatasetConsent,
  DatasetConsentVersions,
  LegalDocument,
  ResearchConsentView,
} from '@thelever-app/consent/published';
import type { FirstAccessView, Region } from '@thelever-app/identity/published';

/**
 * Where the whole first access of an identity is, from Identity and Consent: stopped in a blocked
 * country or under the minimum age, waiting for the age, waiting for the legal documents, or done.
 */
export type FirstAccessStep =
  'blocked-country' | 'age' | 'under-minimum-age' | 'documents' | 'done';

/** What an adult answered to the research question, which never stops them from playing. */
export interface ResearchStatus {
  /** The consents that stand. */
  readonly given: readonly DatasetConsent[];
  /** Whether the research question was answered, so the app does not ask it again. */
  readonly answered: boolean;
  /** Whether the reminder is still to show at the end of a game. */
  readonly reminderDue: boolean;
  /** The version of each text the app has to show. */
  readonly current: DatasetConsentVersions;
}

export interface FirstAccessStatus {
  readonly region: Region;
  readonly step: FirstAccessStep;
  /** The documents still to accept, in the order they are asked for. */
  readonly pending: readonly LegalDocument[];
  /** Of those, the ones accepted before in a version that is no longer enough. */
  readonly changed: readonly LegalDocument[];
  /** The version of each document the app has to show. */
  readonly current: Readonly<Record<LegalDocument, number>>;
  readonly underEighteen: boolean;
  /** The earliest year of birth for which declaring the age also asks for the month. */
  readonly monthOfBirthAskedFrom: number;
  /** None for who is under 18, or has not declared their age: they are not asked. */
  readonly research: ResearchStatus | null;
}

/** The step of Identity first; past it, the documents. The research question stops nobody. */
export function statusOf(
  identity: FirstAccessView,
  consent: ConsentView,
  research: ResearchConsentView,
): FirstAccessStatus {
  const { region, underEighteen, monthOfBirthAskedFrom } = identity;
  const step =
    identity.step !== 'done' ? identity.step : consent.pending.length > 0 ? 'documents' : 'done';
  return {
    region,
    step,
    pending: consent.pending,
    changed: consent.changed,
    current: consent.current,
    underEighteen,
    monthOfBirthAskedFrom,
    research: underEighteen ? null : researchStatusOf(research),
  };
}

function researchStatusOf(research: ResearchConsentView): ResearchStatus {
  const given: DatasetConsent[] = [];
  if (research.researchVersion !== undefined) given.push('research');
  if (research.commercialLicenceVersion !== undefined) given.push('commercial-licence');
  return {
    given,
    answered: research.answered,
    reminderDue: research.reminderDue,
    current: research.current,
  };
}
