/**
 * @thelever-app/consent/contracts
 *
 * The tests every adapter of the Consent ports must pass, in memory or in PostgreSQL. Only for tests.
 */
export { describeAcceptanceRepositoryContract } from './acceptance-repository.contract.ts';
export { describeAnalyticsObjectionRepositoryContract } from './analytics-objection-repository.contract.ts';
export { describeResearchConsentRepositoryContract } from './research-consent-repository.contract.ts';
