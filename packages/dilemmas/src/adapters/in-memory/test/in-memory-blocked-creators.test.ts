import { describeBlockedCreatorsContract } from '../../test/blocked-creators.contract.ts';
import { InMemoryBlockedCreators } from '../in-memory-blocked-creators.ts';

describeBlockedCreatorsContract(
  'InMemoryBlockedCreators',
  async () => new InMemoryBlockedCreators(),
);
