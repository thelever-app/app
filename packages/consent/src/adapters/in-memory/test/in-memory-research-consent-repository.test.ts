import { describeResearchConsentRepositoryContract } from '../../test/research-consent-repository.contract.ts';
import { InMemoryResearchConsentRepository } from '../in-memory-research-consent-repository.ts';

describeResearchConsentRepositoryContract(
  'InMemoryResearchConsentRepository',
  async () => new InMemoryResearchConsentRepository(),
);
