/**
 * @thelever-app/identity/contracts
 *
 * The tests every adapter of the Identity ports must pass, in memory or in PostgreSQL. Only for tests.
 */
export { describeAccountRepositoryContract } from './account-repository.contract.ts';
export { describeDataDeletionRepositoryContract } from './data-deletion-repository.contract.ts';
export { describeFirstAccessRepositoryContract } from './first-access-repository.contract.ts';
