/**
 * @thelever-app/dilemmas/contracts
 *
 * The tests every adapter of the Dilemmas ports must pass, in memory or in PostgreSQL. Only for tests.
 */
export { describeDilemmaRepositoryContract } from './dilemma-repository.contract.ts';
export { describeDilemmaQueriesContract } from './dilemma-queries.contract.ts';
export { describeCatalogQueriesContract } from './catalog-queries.contract.ts';
export { describeWorldResultRepositoryContract } from './world-result-repository.contract.ts';
export { describeDailyReminderRepositoryContract } from './daily-reminder-repository.contract.ts';
export { describeWorldPointsRepositoryContract } from './world-points-repository.contract.ts';
export { describeWorldNicknameRepositoryContract } from './world-nickname-repository.contract.ts';
export { describeBlockedCreatorsContract } from './blocked-creators.contract.ts';
export { describeDailyRequestsContract } from './daily-requests.contract.ts';
