import { describeHistoryRepositoryContract } from '../../test/history-repository.contract.ts';
import { InMemoryHistoryRepository } from '../in-memory-history-repository.ts';

describeHistoryRepositoryContract(
  'InMemoryHistoryRepository',
  async () => new InMemoryHistoryRepository(),
);
