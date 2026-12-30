import type { DatasetConsent } from '../../domain/vos/dataset-consent.vo.ts';

/** Where the research question was answered. */
export const CONSENT_MOMENTS = ['first-access', 'app-open', 'reminder', 'settings'] as const;

export type ConsentMoment = (typeof CONSENT_MOMENTS)[number];

/** What an answer did to a consent: it was given, left without giving, or withdrawn. */
export type ConsentOutcome = 'given' | 'not-given' | 'withdrawn';

/** One answer to one consent, with nothing that identifies who gave it. */
export interface ConsentCount {
  readonly consent: DatasetConsent;
  readonly outcome: ConsentOutcome;
  readonly moment: ConsentMoment;
  /** The language the app was in. */
  readonly language: string;
}

/**
 * The consent counters: how many give, do not give and withdraw each consent, by moment and
 * language, which the documentation of each dataset version tells as its acceptance rates.
 */
export interface ConsentCounters {
  count(counts: readonly ConsentCount[]): Promise<void>;
}
