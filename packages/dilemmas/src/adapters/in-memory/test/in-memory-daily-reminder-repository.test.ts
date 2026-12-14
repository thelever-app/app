import { describeDailyReminderRepositoryContract } from '../../test/daily-reminder-repository.contract.ts';
import { InMemoryDailyReminderRepository } from '../in-memory-daily-reminder-repository.ts';

describeDailyReminderRepositoryContract(
  'InMemoryDailyReminderRepository',
  async () => new InMemoryDailyReminderRepository(),
);
