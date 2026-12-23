import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaCatalog } from '../../../adapters/in-memory/in-memory-dilemma-catalog.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import {
  InMemorySealProvider,
  SEAL_BEFORE_FIRST_ACCESS,
} from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { ManualClock } from '../../../adapters/in-memory/manual-clock.ts';
import { DilemmaNotLikeableError } from '../../../domain/errors/dilemma-not-likeable.error.ts';
import { LikeFromCatalogUseCase } from '../../use-cases/like-from-catalog.use-case.ts';

const OPTIONS = [
  { optionId: 'TestOptionA', text: 'Sí' },
  { optionId: 'TestOptionB', text: 'No' },
];

function setUp() {
  const catalog = new InMemoryDilemmaCatalog([
    { dilemmaId: 'TestDilemmaInCatalog', text: '¿Lo harías?', options: OPTIONS },
    {
      dilemmaId: 'TestDilemmaInExploration',
      text: '¿Lo dirías?',
      options: OPTIONS,
      status: 'in-exploration',
    },
    {
      dilemmaId: 'TestDilemmaOfAna',
      text: '¿Lo contarías?',
      options: OPTIONS,
      creator: 'TestAnaIdentity',
    },
    {
      dilemmaId: 'TestPrivateDilemma',
      text: '¿Lo callarías?',
      options: OPTIONS,
      status: 'private',
      creator: 'TestLuisIdentity',
    },
    {
      dilemmaId: 'TestWithdrawnDilemma',
      text: '¿Lo negarías?',
      options: OPTIONS,
      status: 'withdrawn',
    },
  ]);
  const likes = new InMemoryDilemmaLikes();
  const clock = new ManualClock(new Date('2026-12-18T10:00:00Z'));
  return {
    likes,
    likeFromCatalog: new LikeFromCatalogUseCase(catalog, likes, new InMemorySealProvider(), clock),
  };
}

describe('LikeFromCatalogUseCase', () => {
  it('should keep a like given from the catalog to a public dilemma, at its version', async () => {
    // Arrange
    const dilemmaId = 'TestDilemmaInCatalog';
    const { likes, likeFromCatalog } = setUp();

    // Act
    await likeFromCatalog.execute({ identity: 'TestAnaIdentity', dilemmaId, liked: true });

    // Assert
    expect(likes.likes).toEqual([
      {
        identity: 'TestAnaIdentity',
        dilemmaId,
        version: 1,
        seal: SEAL_BEFORE_FIRST_ACCESS,
        at: new Date('2026-12-18T10:00:00Z'),
        givenIn: 'catalog',
      },
    ]);
  });

  it('should take back the like the identity gave from the catalog', async () => {
    // Arrange
    const { likes, likeFromCatalog } = setUp();
    const like = { identity: 'TestAnaIdentity', dilemmaId: 'TestDilemmaInCatalog' };
    await likeFromCatalog.execute({ ...like, liked: true });

    // Act
    await likeFromCatalog.execute({ ...like, liked: false });

    // Assert
    expect(likes.likes).toEqual([]);
  });

  it('should keep the like the identity gave after playing, which the catalog neither repeats nor takes back', async () => {
    // Arrange
    const { likes, likeFromCatalog } = setUp();
    const like = { identity: 'TestAnaIdentity', dilemmaId: 'TestDilemmaInCatalog' };
    await likes.like({
      ...like,
      version: 1,
      seal: SEAL_BEFORE_FIRST_ACCESS,
      at: new Date('2026-12-17T10:00:00Z'),
    });

    // Act
    await likeFromCatalog.execute({ ...like, liked: true });
    await likeFromCatalog.execute({ ...like, liked: false });

    // Assert
    expect(likes.likes).toEqual([
      {
        ...like,
        version: 1,
        seal: SEAL_BEFORE_FIRST_ACCESS,
        at: new Date('2026-12-17T10:00:00Z'),
        givenIn: 'game',
      },
    ]);
  });

  it.each([
    ['one the identity created', 'TestDilemmaOfAna'],
    ['a private one', 'TestPrivateDilemma'],
    ['one in exploration', 'TestDilemmaInExploration'],
    ['one out of the catalog', 'TestWithdrawnDilemma'],
  ])('should refuse a like from the catalog to %s', async (_case, dilemmaId) => {
    // Arrange
    const { likes, likeFromCatalog } = setUp();

    // Act & Assert
    await expect(
      likeFromCatalog.execute({ identity: 'TestAnaIdentity', dilemmaId, liked: true }),
    ).rejects.toThrow(DilemmaNotLikeableError);
    expect(likes.likes).toEqual([]);
  });
});
