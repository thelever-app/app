import { InMemorySentGameRepository } from '../in-memory-sent-game-repository.ts';
import { describeSentGameRepositoryContract } from '../../test/sent-game-repository.contract.ts';

describeSentGameRepositoryContract(
  'InMemorySentGameRepository',
  async () => new InMemorySentGameRepository(),
);
