import { InMemoryDilemmaPlays } from '../in-memory-dilemma-plays.ts';
import { InMemorySentGameRepository } from '../in-memory-sent-game-repository.ts';
import { describeSentGameRepositoryContract } from '../../test/sent-game-repository.contract.ts';

describeSentGameRepositoryContract('InMemorySentGameRepository', async () => {
  const plays = new InMemoryDilemmaPlays();
  return { sentGames: new InMemorySentGameRepository(plays), plays };
});
