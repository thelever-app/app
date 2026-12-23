import { Dilemma, isCurated } from '@thelever-app/dilemmas';
import { SequentialIdGenerator } from '@thelever-app/dilemmas/in-memory';
import { describeDilemmaLikesContract } from '@thelever-app/game/contracts';
import { describe, expect, it } from 'vitest';
import { PostgresDilemmaRepository } from '../../dilemmas/postgres-dilemma-repository.ts';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresDilemmaLikes } from '../postgres-dilemma-likes.ts';

const database = useTestDatabase<Database>();

const SEAL = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: true,
  objectsToAnalytics: false,
};
const AT = new Date('2026-11-18T10:00:00.123Z');

/** A dilemma saved, which likes refer to. */
async function savedDilemma(): Promise<string> {
  await emptyTables(database.db());
  const dilemma = Dilemma.create(
    {
      text: 'TestText',
      options: ['TestPull', 'TestWait'],
      language: 'es',
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new SequentialIdGenerator('dilemma'),
  );
  await new PostgresDilemmaRepository(database.db()).save(dilemma);
  return dilemma.id;
}

/** One of the curated catalog, which its id tells. */
async function savedCuratedDilemma(): Promise<string> {
  const repository = new PostgresDilemmaRepository(database.db());
  const dilemma = (await repository.findById('dilemma-1'))!.toSnapshot();
  const options = dilemma.version.options.map(({ text }, index) => ({
    id: `TestCuratedOption${index}`,
    text,
  }));
  await repository.save(
    Dilemma.restore({
      ...dilemma,
      id: 'dlm-1',
      publicId: 'TestCuratedPublicId',
      version: { ...dilemma.version, options },
    }),
  );
  return 'dlm-1';
}

describeDilemmaLikesContract('PostgresDilemmaLikes', async () => ({
  dilemmaId: await savedDilemma(),
  curatedId: await savedCuratedDilemma(),
  likes: new PostgresDilemmaLikes(database.db(), isCurated),
}));

describe('PostgresDilemmaLikes', () => {
  it('should keep one like per identity and dilemma, with the seal of the first one', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());

    // Act
    await likes.like({ identity: 'TestLuisIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });
    await likes.like({
      identity: 'TestLuisIdentity',
      dilemmaId,
      version: 1,
      seal: { ...SEAL, underEighteen: false },
      at: new Date(AT.getTime() + 1000),
    });

    // Assert
    const rows = await database.db().selectFrom('dilemma_likes').selectAll().execute();
    expect(rows).toEqual([
      {
        identity: 'TestLuisIdentity',
        dilemma_id: dilemmaId,
        version: 1,
        given_in: 'game',
        liked_at: AT,
        game_consent_version: 'TestGameConsentVersion',
        research_consent_version: null,
        commercial_licence_consent_version: null,
        under_eighteen: true,
        objects_to_analytics: false,
      },
    ]);
    expect(await likes.hasLiked('TestLuisIdentity', dilemmaId, 1)).toBe(true);
    expect(await likes.hasLiked('TestAnaIdentity', dilemmaId, 1)).toBe(false);
  });

  it('should take back the like of an identity to a dilemma, and only that one', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());
    await likes.like({ identity: 'TestLuisIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });
    await likes.like({ identity: 'TestAnaIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });

    // Act
    await likes.unlike('TestLuisIdentity', dilemmaId);
    await likes.unlike('TestMartaIdentity', dilemmaId);

    // Assert
    expect(await likes.hasLiked('TestLuisIdentity', dilemmaId, 1)).toBe(false);
    expect(await likes.hasLiked('TestAnaIdentity', dilemmaId, 1)).toBe(true);
  });

  it('should make a like given from the catalog count as one of a game', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    await database
      .db()
      .insertInto('dilemma_likes')
      .values({
        identity: 'TestLuisIdentity',
        dilemma_id: dilemmaId,
        version: 1,
        given_in: 'catalog',
        liked_at: AT,
        game_consent_version: 'TestOlderVersion',
        research_consent_version: null,
        commercial_licence_consent_version: null,
        under_eighteen: false,
        objects_to_analytics: false,
      })
      .execute();

    // Act
    await new PostgresDilemmaLikes(database.db()).like({
      identity: 'TestLuisIdentity',
      dilemmaId,
      version: 1,
      seal: SEAL,
      at: AT,
    });

    // Assert
    const row = await database
      .db()
      .selectFrom('dilemma_likes')
      .selectAll()
      .executeTakeFirstOrThrow();
    expect(row).toMatchObject({ given_in: 'game', game_consent_version: 'TestGameConsentVersion' });
  });

  it('should keep a like given from the catalog, and take back only one given from it', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());
    await likes.like({ identity: 'TestAnaIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });

    // Act
    await likes.likeFromCatalog({
      identity: 'TestLuisIdentity',
      dilemmaId,
      version: 1,
      seal: SEAL,
      at: AT,
    });
    await likes.likeFromCatalog({
      identity: 'TestAnaIdentity',
      dilemmaId,
      version: 1,
      seal: SEAL,
      at: AT,
    });
    await likes.unlikeFromCatalog('TestAnaIdentity', dilemmaId);

    // Assert
    const rows = await database
      .db()
      .selectFrom('dilemma_likes')
      .select(['identity', 'given_in'])
      .orderBy('identity')
      .execute();
    expect(rows).toEqual([
      { identity: 'TestAnaIdentity', given_in: 'game' },
      { identity: 'TestLuisIdentity', given_in: 'catalog' },
    ]);

    // Act
    await likes.unlikeFromCatalog('TestLuisIdentity', dilemmaId);

    // Assert
    expect(await likes.hasLiked('TestLuisIdentity', dilemmaId, 1)).toBe(false);
  });

  it('should count the likes of each dilemma with any, by where they were given', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());
    await likes.like({ identity: 'TestAnaIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });
    await likes.like({ identity: 'TestLuisIdentity', dilemmaId, version: 1, seal: SEAL, at: AT });
    await likes.likeFromCatalog({
      identity: 'TestMartaIdentity',
      dilemmaId,
      version: 1,
      seal: SEAL,
      at: AT,
    });

    // Act
    const counts = await likes.countsOf([{ dilemmaId }, { dilemmaId: 'TestOtherDilemmaId' }]);

    // Assert
    expect(counts).toEqual([{ dilemmaId, game: 2, catalog: 1 }]);
  });

  it('should give the account the likes of a device that signs in, once for each dilemma', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());
    await likes.like({ identity: 'TestAccount', dilemmaId, version: 1, seal: SEAL, at: AT });
    await likes.like({
      identity: 'TestPhone',
      dilemmaId,
      version: 1,
      seal: SEAL,
      at: new Date('2026-11-19T10:00:00Z'),
    });

    // Act
    await likes.moveAllOf('TestPhone', 'TestAccount');

    // Assert
    expect((await likes.likesOf('TestAccount')).map(({ at }) => at)).toEqual([AT]);
    expect(await likes.likesOf('TestPhone')).toEqual([]);
  });

  it('should give the account the like of a dilemma only the device liked', async () => {
    // Arrange
    const dilemmaId = await savedDilemma();
    const likes = new PostgresDilemmaLikes(database.db());
    await likes.like({ identity: 'TestPhone', dilemmaId, version: 1, seal: SEAL, at: AT });

    // Act
    await likes.moveAllOf('TestPhone', 'TestAccount');

    // Assert
    expect(await likes.hasLiked('TestAccount', dilemmaId, 1)).toBe(true);
    expect(await likes.hasLiked('TestPhone', dilemmaId, 1)).toBe(false);
  });
});
