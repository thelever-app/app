import { InMemoryDilemmaPlays } from '../in-memory-dilemma-plays.ts';
import { InMemoryGameRepository } from '../in-memory-game-repository.ts';
import { InMemoryRoomRepository } from '../in-memory-room-repository.ts';
import { GAP_MARKER } from '../../../application/ports/dilemma-catalog.port.ts';
import { CONTRACT_DILEMMAS } from '../../test/dilemma-catalog.contract.ts';
import { describeGameRepositoryContract } from '../../test/game-repository.contract.ts';

describeGameRepositoryContract('InMemoryGameRepository', async () => {
  const plays = new InMemoryDilemmaPlays();
  return {
    games: new InMemoryGameRepository(plays),
    plays,
    rooms: new InMemoryRoomRepository(),
    dilemmas: CONTRACT_DILEMMAS.map(({ text, options, fixedOrder }, index) => ({
      dilemmaId: `TestDilemma${index + 1}`,
      version: 1,
      optionIds: options.map((_, optionIndex) => `TestDilemma${index + 1}Option${optionIndex + 1}`),
      hasGap: text.includes(GAP_MARKER),
      fixedOrder,
    })),
  };
});
