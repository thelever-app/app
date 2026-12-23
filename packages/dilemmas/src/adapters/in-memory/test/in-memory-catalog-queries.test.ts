import type { LikesAndAnswers } from '../../../application/ports/played-dilemmas.port.ts';
import { describeCatalogQueriesContract } from '../../test/catalog-queries.contract.ts';
import { InMemoryCatalogQueries } from '../in-memory-catalog-queries.ts';
import { InMemoryDilemmaRepository } from '../in-memory-dilemma-repository.ts';

describeCatalogQueriesContract('InMemoryCatalogQueries', async () => {
  const repository = new InMemoryDilemmaRepository();
  const played = new Map<string, LikesAndAnswers>();
  return {
    repository,
    queries: new InMemoryCatalogQueries(repository, {
      likesAndAnswersOf: async (dilemmaIds) =>
        dilemmaIds.map(
          (dilemmaId) =>
            played.get(dilemmaId) ?? { dilemmaId, gameLikes: 0, catalogLikes: 0, answers: 0 },
        ),
    }),
    play: async (counts) => {
      played.set(counts.dilemmaId, counts);
    },
  };
});
