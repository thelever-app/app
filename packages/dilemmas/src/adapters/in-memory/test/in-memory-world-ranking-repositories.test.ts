import { describeWorldNicknameRepositoryContract } from '../../test/world-nickname-repository.contract.ts';
import { describeWorldPointsRepositoryContract } from '../../test/world-points-repository.contract.ts';
import { InMemoryWorldNicknameRepository } from '../in-memory-world-nickname-repository.ts';
import { InMemoryWorldPointsRepository } from '../in-memory-world-points-repository.ts';

describeWorldPointsRepositoryContract(
  'InMemoryWorldPointsRepository',
  async () => new InMemoryWorldPointsRepository(),
);

describeWorldNicknameRepositoryContract(
  'InMemoryWorldNicknameRepository',
  async () => new InMemoryWorldNicknameRepository(),
);
