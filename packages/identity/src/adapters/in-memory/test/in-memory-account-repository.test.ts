import { describeAccountRepositoryContract } from '../../test/account-repository.contract.ts';
import { InMemoryAccountRepository } from '../in-memory-account-repository.ts';

describeAccountRepositoryContract(
  'InMemoryAccountRepository',
  async () => new InMemoryAccountRepository(),
);
