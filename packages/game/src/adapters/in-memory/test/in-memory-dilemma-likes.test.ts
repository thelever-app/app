import { describeDilemmaLikesContract } from '../../test/dilemma-likes.contract.ts';
import { InMemoryDilemmaLikes } from '../in-memory-dilemma-likes.ts';

describeDilemmaLikesContract('InMemoryDilemmaLikes', async () => ({
  likes: new InMemoryDilemmaLikes((id) => id === 'TestCurated'),
  dilemmaId: 'TestDilemma',
  curatedId: 'TestCurated',
}));
