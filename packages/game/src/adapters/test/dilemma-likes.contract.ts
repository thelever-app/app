import { describe, expect, it } from 'vitest';
import type { DilemmaLikes } from '../../application/ports/dilemma-likes.port.ts';

const SEAL = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};
const AT = new Date('2026-12-23T10:00:00.123Z');

/**
 * What every DilemmaLikes must do with the versions of a dilemma, in memory or in PostgreSQL (ADR
 * 0002). `create` returns no likes, the id of a dilemma of a player that can be liked, and the one of
 * another of the curated catalog.
 */
export function describeDilemmaLikesContract(
  name: string,
  create: () => Promise<{
    readonly likes: DilemmaLikes;
    readonly dilemmaId: string;
    readonly curatedId: string;
  }>,
): void {
  describe(`${name} (DilemmaLikes contract)`, () => {
    const setUp = async () => {
      const { likes, dilemmaId, curatedId } = await create();
      return {
        likes,
        dilemmaId,
        curatedId,
        like: (version: number, identity = 'TestAna') => ({
          identity,
          dilemmaId,
          version,
          seal: SEAL,
          at: AT,
        }),
      };
    };

    it('should say an identity liked the version it liked and the earlier ones, not a later one', async () => {
      // Arrange
      const { likes, dilemmaId, like } = await setUp();

      // Act
      await likes.like(like(2));

      // Assert
      expect(await likes.hasLiked('TestAna', dilemmaId, 1)).toBe(true);
      expect(await likes.hasLiked('TestAna', dilemmaId, 2)).toBe(true);
      expect(await likes.hasLiked('TestAna', dilemmaId, 3)).toBe(false);
      expect(await likes.hasLiked('TestLuis', dilemmaId, 2)).toBe(false);
    });

    it('should say an identity liked every version of a curated dilemma it liked', async () => {
      // Arrange
      const { likes, curatedId, like } = await setUp();

      // Act
      await likes.like({ ...like(1), dilemmaId: curatedId });

      // Assert
      expect(await likes.hasLiked('TestAna', curatedId, 2)).toBe(true);
      expect(await likes.hasLiked('TestLuis', curatedId, 1)).toBe(false);
    });

    it('should count once who likes a dilemma again, at the last version they liked', async () => {
      // Arrange
      const { likes, dilemmaId, like } = await setUp();
      await likes.like(like(2));

      // Act
      await likes.like(like(3));
      await likes.like(like(1));

      // Assert
      expect(await likes.countsOf([{ dilemmaId }])).toEqual([{ dilemmaId, game: 1, catalog: 0 }]);
      expect((await likes.likesOf('TestAna')).map(({ version }) => version)).toEqual([3]);
    });

    it('should count of each dilemma only the version given, or every one', async () => {
      // Arrange
      const { likes, dilemmaId, like } = await setUp();
      await likes.like(like(1));
      await likes.like(like(2, 'TestLuis'));
      await likes.likeFromCatalog(like(2, 'TestMarta'));

      // Act & Assert
      expect(await likes.countsOf([{ dilemmaId, version: 2 }])).toEqual([
        { dilemmaId, game: 1, catalog: 1 },
      ]);
      expect(await likes.countsOf([{ dilemmaId }])).toEqual([{ dilemmaId, game: 2, catalog: 1 }]);
      expect(await likes.countsOf([{ dilemmaId, version: 3 }])).toEqual([]);
    });

    it('should let the catalog like a later version, but not one already liked in a game', async () => {
      // Arrange
      const { likes, dilemmaId, like } = await setUp();
      await likes.like(like(1));
      await likes.like(like(2, 'TestLuis'));

      // Act
      await likes.likeFromCatalog(like(2));
      await likes.likeFromCatalog(like(2, 'TestLuis'));

      // Assert
      expect(await likes.countsOf([{ dilemmaId, version: 2 }])).toEqual([
        { dilemmaId, game: 1, catalog: 1 },
      ]);
    });

    it('should leave the account that takes the likes of a device with the later version of the two', async () => {
      // Arrange
      const { likes, like } = await setUp();
      await likes.like(like(1, 'TestAccount'));
      await likes.like(like(2, 'TestPhone'));

      // Act
      await likes.moveAllOf('TestPhone', 'TestAccount');

      // Assert
      expect((await likes.likesOf('TestAccount')).map(({ version }) => version)).toEqual([2]);
      expect(await likes.likesOf('TestPhone')).toEqual([]);
    });
  });
}
