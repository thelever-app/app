import { describeFeedbackRepositoryContract } from '../../test/feedback-repository.contract.ts';
import { InMemoryFeedbackRepository } from '../in-memory-feedback-repository.ts';

describeFeedbackRepositoryContract(
  'InMemoryFeedbackRepository',
  async () => new InMemoryFeedbackRepository(),
);
