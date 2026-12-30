/**
 * The two optional consents about the dataset, asked of adults only and each on its own: the
 * research consent, for the games of the player to count for research, and the commercial licence
 * consent, for their data to be licensed, which only exists with the first.
 */
export const DATASET_CONSENTS = ['research', 'commercial-licence'] as const;

export type DatasetConsent = (typeof DATASET_CONSENTS)[number];

/** The version of each text that is given now. */
export type DatasetConsentVersions = Readonly<Record<DatasetConsent, number>>;

/** What is published: the first text of each. */
export const DATASET_CONSENT_VERSIONS: DatasetConsentVersions = {
  research: 1,
  'commercial-licence': 1,
};
