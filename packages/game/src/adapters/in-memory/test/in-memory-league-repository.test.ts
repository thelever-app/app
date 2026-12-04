import { describeLeagueRepositoryContract } from '../../test/league-repository.contract.ts';
import { InMemoryLeagueDayRepository } from '../in-memory-league-day-repository.ts';
import { InMemoryLeagueRepository } from '../in-memory-league-repository.ts';

describeLeagueRepositoryContract('InMemoryLeagueRepository', async () => {
  const days = new InMemoryLeagueDayRepository();
  return { leagues: new InMemoryLeagueRepository(days), days };
});
