import { describe, expect, it } from 'vitest';
import { DilemmaChangedMeanwhileError } from '../../application/errors/dilemma-changed-meanwhile.error.ts';
import type { DilemmaRepository } from '../../application/ports/dilemma-repository.port.ts';
import {
  Dilemma,
  type DilemmaSnapshot,
  type FilterOutcome,
  type Rejection,
} from '../../domain/entities/dilemma.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { FixedIdGenerator } from '../../domain/test/support/fixed-id-generator.ts';

function dilemma(): Dilemma {
  return Dilemma.create(
    {
      text: 'TestDilemmaText',
      language: 'es',
      options: ['TestOption1', 'TestOption2', 'TestOption3'],
      category: 'honesty',
      tags: ['testtag1', 'testtag2'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(
      'TestDilemmaId',
      'TestOptionId1',
      'TestOptionId2',
      'TestOptionId3',
      'TestDilemmaPublicId',
    ),
  );
}

/** The dilemma at its second version, which drops an option and adds another one. */
function revised(): Dilemma {
  const revisedDilemma = dilemma();
  revisedDilemma.revise(
    {
      text: 'TestRevisedText',
      options: [
        { id: 'TestOptionId1', text: 'TestOption1' },
        { id: 'TestOptionId3', text: 'TestOption3' },
        { text: 'TestOption4' },
      ],
      category: 'loyalty',
      tags: ['testtag3'],
      minimumAge: 18,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator('TestOptionId4'),
  );
  return revisedDilemma;
}

/** The English translation of the first version of dilemma(). */
function translation(): Dilemma {
  return Dilemma.translate(
    dilemma(),
    {
      language: 'en',
      name: 'TestTranslatedName',
      text: 'TestTranslatedText',
      options: ['TestTranslatedOption1', 'TestTranslatedOption2', 'TestTranslatedOption3'],
      tags: ['testtranslatedtag'],
    },
    new FixedIdGenerator(
      'TestTranslationId',
      'TestTranslationOptionId1',
      'TestTranslationOptionId2',
      'TestTranslationOptionId3',
      'TestTranslationPublicId',
    ),
  );
}

/** Arguments for the options of the first version of dilemma(). */
const ARGUMENTS = {
  context: 'TestContext',
  options: ['TestOptionId1', 'TestOptionId2', 'TestOptionId3'].map((optionId) => ({
    optionId,
    for: `TestFor${optionId}`,
    against: `TestAgainst${optionId}`,
  })),
};

/** A dilemma of the curated catalog with that number, in Spanish, in the catalog and named unless said. */
function curated(number: number, minimumAge: MinimumAge = 16, named = true): Dilemma {
  const id = `dlm-${number}`;
  return Dilemma.create(
    {
      text: `TestText${number}`,
      language: 'es',
      ...(named ? { name: `TestName${number}` } : {}),
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: ['testtag'],
      minimumAge,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(id, `${id}-option-1`, `${id}-option-2`, `${id}-public`),
  );
}

/** Its English translation, as the import makes it. */
function inEnglish(original: Dilemma): Dilemma {
  const options = ['TestOptionAEn', 'TestOptionBEn'];
  const id = `${original.id}-en`;
  return Dilemma.translate(
    original,
    {
      language: 'en',
      name: `${original.name}En`,
      text: `${original.text}En`,
      options,
      tags: [],
    },
    new FixedIdGenerator(
      id,
      ...options.map((_, index) => `${id}-option-${index + 1}`),
      `${id}-public`,
    ),
  );
}

/** The dilemma, compromising. */
function compromising(dilemma: Dilemma): Dilemma {
  const snapshot = dilemma.toSnapshot();
  return Dilemma.restore({ ...snapshot, version: { ...snapshot.version, compromising: true } });
}

/** The dilemma with its arguments reviewed. */
function argued(dilemma: Dilemma): Dilemma {
  dilemma.argue({
    context: 'TestContext',
    options: dilemma.options.map(({ id }) => ({
      optionId: id,
      for: `TestFor${id}`,
      against: `TestAgainst${id}`,
    })),
  });
  return dilemma;
}

/** The dilemma with its current version in that status. */
function inStatus(dilemma: Dilemma, status: DilemmaSnapshot['version']['status']): Dilemma {
  const snapshot = dilemma.toSnapshot();
  return Dilemma.restore({ ...snapshot, version: { ...snapshot.version, status } });
}

/** A private dilemma of that player, at its first version, as the filter left it. */
function privateDilemma(
  id = 'TestPrivateId',
  identity = 'TestCreatorIdentity',
  filter: FilterOutcome = 'approved',
): Dilemma {
  return Dilemma.createPrivate(
    {
      text: `TestTextOf${id}`,
      language: 'es',
      options: [{ text: 'TestOption1' }, { text: 'TestOption2' }],
      category: 'honesty',
      tags: ['testtag'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    identity,
    filter,
    new FixedIdGenerator(id, `${id}Option1`, `${id}Option2`, `${id}PublicId`),
  );
}

/** Its creator changes the text of the dilemma, with what the filter said of the change. */
function changed(dilemma: Dilemma, text: string, filter: FilterOutcome): Dilemma {
  dilemma.edit(
    {
      text,
      options: dilemma.options.map(({ id, text: option }) => ({ id, text: option })),
      category: dilemma.category,
      tags: [...dilemma.tags],
      minimumAge: dilemma.minimumAge,
      type: dilemma.type,
      compromising: dilemma.compromising,
      scale: dilemma.scale,
      fixedOrder: dilemma.fixedOrder,
    },
    filter,
    new FixedIdGenerator(),
  );
  return dilemma;
}

/** A translation of the current version of a private dilemma into that language. */
function translated(original: Dilemma, language: string): Dilemma {
  const id = `${original.id}-${language}`;
  return Dilemma.translate(
    original,
    {
      language,
      text: `${original.text}-${language}`,
      options: original.options.map(({ text }) => `${text}-${language}`),
      tags: [],
    },
    new FixedIdGenerator(id, `${id}-option-1`, `${id}-option-2`, `${id}-public`),
  );
}

/** Why the curation team rejected a version, with milliseconds so a repository that rounds fails. */
const REJECTION: Rejection = {
  facts: { es: 'TestHechos', en: 'TestFacts' },
  rule: 'TestRule',
  decidedAt: new Date('2026-12-16T10:00:00.123Z'),
};

/**
 * What every DilemmaRepository must do, in memory or in PostgreSQL (ADR 0002).
 * `create` returns a repository with no dilemmas.
 */
export function describeDilemmaRepositoryContract(
  name: string,
  create: () => Promise<DilemmaRepository>,
): void {
  describe(`${name} (DilemmaRepository contract)`, () => {
    describe('findById', () => {
      it('should find a saved dilemma as it was saved, with its options in order', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());

        // Act
        const found = await repository.findById('TestDilemmaId');

        // Assert
        expect(found?.toSnapshot()).toEqual(dilemma().toSnapshot());
      });

      it('should return undefined if the dilemma does not exist', async () => {
        // Arrange
        const repository = await create();

        // Act
        const found = await repository.findById('TestUnknownId');

        // Assert
        expect(found).toBeUndefined();
      });

      it('should return a copy, not the saved dilemma', async () => {
        // Arrange
        const repository = await create();
        const saved = dilemma();
        await repository.save(saved);

        // Act
        const found = await repository.findById('TestDilemmaId');

        // Assert
        expect(found).not.toBe(saved);
      });

      it('should find the current version of a revised dilemma', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(revised());

        // Act
        const found = await repository.findById('TestDilemmaId');

        // Assert
        expect(found?.toSnapshot()).toEqual(revised().toSnapshot());
      });
    });

    describe('findByPublicId', () => {
      it('should find the dilemma with that public id at its current version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(revised());

        // Act
        const found = await repository.findByPublicId('TestDilemmaPublicId');

        // Assert
        expect(found?.id).toBe('TestDilemmaId');
        expect(found?.version).toBe(2);
      });

      it('should return undefined if no dilemma has that public id', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());

        // Act
        const found = await repository.findByPublicId('TestDilemmaId');

        // Assert
        expect(found).toBeUndefined();
      });
    });

    describe('findVersion', () => {
      it('should find an earlier version as it was saved', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(revised());

        // Act
        const found = await repository.findVersion('TestDilemmaId', 1);

        // Assert
        expect(found?.toSnapshot()).toEqual(dilemma().toSnapshot());
      });

      it('should find the current version too', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(revised());

        // Act
        const found = await repository.findVersion('TestDilemmaId', 2);

        // Assert
        expect(found?.toSnapshot()).toEqual(revised().toSnapshot());
      });

      it('should return undefined if the version does not exist', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());

        // Act
        const found = await repository.findVersion('TestDilemmaId', 2);

        // Assert
        expect(found).toBeUndefined();
      });

      it('should return undefined if the dilemma does not exist', async () => {
        // Arrange
        const repository = await create();

        // Act
        const found = await repository.findVersion('TestUnknownId', 1);

        // Assert
        expect(found).toBeUndefined();
      });
    });

    describe('save', () => {
      it('should keep a new status and visibility without making a new version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        // As the moderation of a version will, until the dilemma has operations for it.
        const snapshot = dilemma().toSnapshot();
        const hidden = Dilemma.restore({
          ...snapshot,
          visibility: 'private',
          version: { ...snapshot.version, status: 'hidden-by-reports' },
        });

        // Act
        await repository.save(hidden);

        // Assert
        const found = await repository.findById('TestDilemmaId');
        expect(found?.toSnapshot()).toEqual(hidden.toSnapshot());
        expect((await repository.findVersion('TestDilemmaId', 1))?.status).toBe(
          'hidden-by-reports',
        );
      });

      it('should keep a new name and new arguments without making a new version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        const argued = dilemma();
        argued.rename('TestName');
        argued.argue(ARGUMENTS);

        // Act
        await repository.save(argued);

        // Assert
        const found = await repository.findById('TestDilemmaId');
        expect(found?.version).toBe(1);
        expect(found?.name).toBe('TestName');
        expect(found?.arguments).toEqual(ARGUMENTS);
      });

      it('should keep the arguments of each version apart', async () => {
        // Arrange
        const repository = await create();
        const argued = dilemma();
        argued.argue(ARGUMENTS);
        await repository.save(argued);

        // Act
        await repository.save(revised());

        // Assert
        expect((await repository.findVersion('TestDilemmaId', 1))?.arguments).toEqual(ARGUMENTS);
        expect((await repository.findVersion('TestDilemmaId', 2))?.arguments).toBeUndefined();
      });

      it('should keep a translation with what it translates', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());

        // Act
        await repository.save(translation());

        // Assert
        expect((await repository.findById('TestTranslationId'))?.toSnapshot()).toEqual(
          translation().toSnapshot(),
        );
      });

      it('should keep the earlier versions when it saves a new one', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());

        // Act
        await repository.save(revised());

        // Assert
        expect((await repository.findVersion('TestDilemmaId', 1))?.options).toHaveLength(3);
        expect((await repository.findVersion('TestDilemmaId', 2))?.text).toBe('TestRevisedText');
      });
    });

    describe('private dilemmas', () => {
      it('should keep the changes in review apart from the version games play', async () => {
        // Arrange
        const repository = await create();
        await repository.save(privateDilemma());
        const withChanges = changed(privateDilemma(), 'TestChangedText', 'doubtful');

        // Act
        await repository.save(withChanges);

        // Assert
        const found = await repository.findById('TestPrivateId');
        expect(found?.toSnapshot()).toEqual(withChanges.toSnapshot());
        expect(found?.version).toBe(1);
        expect(found?.pending?.number).toBe(2);
        expect(found?.pending?.text).toBe('TestChangedText');
        expect(await repository.findVersion('TestPrivateId', 2)).toBeUndefined();
        expect((await repository.findVersion('TestPrivateId', 1))?.pending).toBeUndefined();
      });

      it('should forget the changes in review once discarded, and keep the next ones', async () => {
        // Arrange
        const repository = await create();
        const dilemma = changed(privateDilemma(), 'TestChangedText', 'doubtful');
        await repository.save(dilemma);
        dilemma.discardChanges();
        await repository.save(dilemma);
        const discarded = await repository.findById('TestPrivateId');

        // Act
        await repository.save(changed(dilemma, 'TestOtherText', 'doubtful'));

        // Assert
        expect(discarded?.pending).toBeUndefined();
        const found = await repository.findById('TestPrivateId');
        expect(found?.pending?.number).toBe(3);
        expect(found?.pending?.text).toBe('TestOtherText');
      });

      it('should play the changes in review once approved, as a new version', async () => {
        // Arrange
        const repository = await create();
        const dilemma = changed(privateDilemma(), 'TestChangedText', 'doubtful');
        await repository.save(dilemma);
        dilemma.approveVersion(2);

        // Act
        await repository.save(dilemma);

        // Assert
        const found = await repository.findById('TestPrivateId');
        expect(found?.toSnapshot()).toEqual(dilemma.toSnapshot());
        expect(found?.pending).toBeUndefined();
        expect((await repository.findVersion('TestPrivateId', 2))?.text).toBe('TestChangedText');
        expect((await repository.findVersion('TestPrivateId', 1))?.text).toBe(
          'TestTextOfTestPrivateId',
        );
      });

      it('should keep why the curation team rejected a version, with that version only', async () => {
        // Arrange
        const repository = await create();
        const dilemma = privateDilemma('TestPrivateId', 'TestCreatorIdentity', 'doubtful');
        await repository.save(dilemma);
        dilemma.rejectVersion(1, REJECTION);
        await repository.save(dilemma);
        const rejected = await repository.findById('TestPrivateId');

        // Act
        await repository.save(changed(dilemma, 'TestChangedText', 'approved'));

        // Assert
        expect(rejected?.status).toBe('rejected');
        expect(rejected?.rejection).toEqual(REJECTION);
        expect((await repository.findById('TestPrivateId'))?.rejection).toBeUndefined();
        expect((await repository.findVersion('TestPrivateId', 1))?.rejection).toEqual(REJECTION);
      });

      it('should keep a dilemma its creator deleted after a report, withdrawn and no longer theirs', async () => {
        // Arrange
        const repository = await create();
        const dilemma = changed(privateDilemma(), 'TestChangedText', 'doubtful');
        await repository.save(dilemma);
        dilemma.withdrawAndUnlink();

        // Act
        await repository.save(dilemma);

        // Assert
        const found = await repository.findById('TestPrivateId');
        expect(found?.toSnapshot()).toEqual(dilemma.toSnapshot());
        expect(found?.creator).toEqual({ type: 'unlinked-player' });
        expect(await repository.findCreatedBy('TestCreatorIdentity')).toEqual([]);
      });

      it("should find the originals a player created, the newest first, and no one else's", async () => {
        // Arrange
        const repository = await create();
        const older = privateDilemma('TestOlderId');
        await repository.save(older);
        await repository.save(translated(older, 'en'));
        await repository.save(privateDilemma('TestOthersId', 'TestOtherIdentity'));
        await repository.save(dilemma());
        const newer = changed(privateDilemma('TestNewerId'), 'TestChangedText', 'doubtful');
        await repository.save(newer);

        // Act
        const found = await repository.findCreatedBy('TestCreatorIdentity');

        // Assert
        expect(found.map((created) => created.toSnapshot())).toEqual([
          newer.toSnapshot(),
          older.toSnapshot(),
        ]);
      });

      it('should keep a dilemma its creator published where each step leaves it', async () => {
        // Arrange
        const repository = await create();
        const dilemma = privateDilemma();
        const steps: ((dilemma: Dilemma) => void)[] = [
          (published) => published.publish('doubtful'),
          (published) => published.rejectVersion(1, REJECTION),
          (published) => changed(published, 'TestChangedText', 'approved').publish('approved'),
          (published) => published.enterCatalog(),
          (published) => changed(published, 'TestChangedAgain', 'doubtful'),
          (published) => published.discardChanges(),
          (published) => published.makePrivate(),
          (published) => published.publish('approved'),
          (published) => published.leaveExploration(),
        ];
        await repository.save(dilemma);

        for (const step of steps) {
          // Act
          const found = (await repository.findById('TestPrivateId'))!;
          step(found);
          step(dilemma);
          await repository.save(found);

          // Assert
          expect((await repository.findById('TestPrivateId'))?.toSnapshot()).toEqual(
            dilemma.toSnapshot(),
          );
        }
      });

      it('should keep the number of the changes discarded, so no other changes take it', async () => {
        // Arrange
        const repository = await create();
        await repository.save(changed(privateDilemma(), 'TestChangedText', 'doubtful'));
        const discarding = (await repository.findById('TestPrivateId'))!;
        discarding.discardChanges();
        await repository.save(discarding);

        // Act
        const found = (await repository.findById('TestPrivateId'))!;

        // Assert
        expect(found.toSnapshot()).toEqual(discarding.toSnapshot());
        expect(changed(found, 'TestOtherText', 'approved').version).toBe(3);
      });

      it('should keep that its creator reviewed a translation without changing it', async () => {
        // Arrange
        const repository = await create();
        const original = privateDilemma();
        await repository.save(original);
        await repository.save(translated(original, 'en'));
        const [english] = await repository.findTranslationsOf('TestPrivateId');
        english!.correctTranslation({
          text: english!.text,
          options: english!.options.map(({ text }) => text),
        });

        // Act
        await repository.save(english!);

        // Assert
        const [found] = await repository.findTranslationsOf('TestPrivateId');
        expect([found?.version, found?.translation]).toEqual([1, 'reviewed']);
      });

      it('should not save one somebody else changed since it was read', async () => {
        // Arrange
        const repository = await create();
        await repository.save(privateDilemma());
        const first = (await repository.findById('TestPrivateId'))!;
        const second = (await repository.findById('TestPrivateId'))!;
        await repository.save(changed(first, 'TestChangedText', 'approved'));

        // Act & Assert
        second.publish('approved');
        await expect(repository.save(second)).rejects.toThrow(DilemmaChangedMeanwhileError);
        expect((await repository.findById('TestPrivateId'))?.toSnapshot()).toEqual(
          first.toSnapshot(),
        );
      });

      it('should not bring back one deleted since it was read', async () => {
        // Arrange
        const repository = await create();
        await repository.save(privateDilemma());
        const read = (await repository.findById('TestPrivateId'))!;
        await repository.delete('TestPrivateId');

        // Act & Assert
        await expect(repository.save(read)).rejects.toThrow(DilemmaChangedMeanwhileError);
        expect(await repository.findById('TestPrivateId')).toBeUndefined();
      });

      it('should save again and again the one it read, while nobody else changes it', async () => {
        // Arrange
        const repository = await create();
        await repository.save(privateDilemma());
        const read = (await repository.findById('TestPrivateId'))!;
        await repository.save(changed(read, 'TestChangedText', 'approved'));

        // Act
        await repository.save(changed(read, 'TestChangedAgain', 'approved'));

        // Assert
        expect((await repository.findById('TestPrivateId'))?.text).toBe('TestChangedAgain');
      });

      it('should find the originals of players in exploration, the oldest first', async () => {
        // Arrange
        const repository = await create();
        const exploring = (id: string) => {
          const original = privateDilemma(id);
          const inFrench = translated(original, 'fr');
          original.publish('approved');
          inFrench.followPublicationOf(original, 'approved');
          return [original, inFrench] as const;
        };
        const [older, olderInFrench] = exploring('TestOlderId');
        const [orphan] = exploring('TestOrphanId');
        orphan.unlink();
        const [accepted] = exploring('TestAcceptedId');
        accepted.enterCatalog();
        for (const saved of [
          older,
          olderInFrench,
          orphan,
          accepted,
          privateDilemma(),
          inStatus(dilemma(), 'in-exploration'),
        ]) {
          await repository.save(saved);
        }

        // Act
        const ids = await repository.findIdsInExploration();

        // Assert
        expect(ids).toEqual(['TestOlderId', 'TestOrphanId']);
      });

      it('should find every translation of an original, at its current version', async () => {
        // Arrange
        const repository = await create();
        const original = privateDilemma();
        await repository.save(original);
        const inEnglish = translated(original, 'en');
        const inFrench = translated(original, 'fr');
        for (const translation of [inEnglish, inFrench]) await repository.save(translation);
        const other = privateDilemma('TestOtherId');
        await repository.save(other);
        await repository.save(translated(other, 'en'));

        // Act
        const found = await repository.findTranslationsOf('TestPrivateId');

        // Assert
        expect(
          found
            .map((translation) => translation.toSnapshot())
            .sort((a, b) => a.id.localeCompare(b.id)),
        ).toEqual([inEnglish.toSnapshot(), inFrench.toSnapshot()]);
        expect(await repository.findTranslationsOf('TestOtherId-en')).toEqual([]);
      });

      it('should delete a dilemma with every version of it, its translation first', async () => {
        // Arrange
        const repository = await create();
        const original = privateDilemma('TestPrivateId', 'TestCreatorIdentity', 'doubtful');
        await repository.save(original);
        original.rejectVersion(1, REJECTION);
        await repository.save(original);
        await repository.save(changed(original, 'TestChangedText', 'approved'));
        await repository.save(changed(original, 'TestOtherText', 'doubtful'));
        const translation = translated(original, 'en');
        await repository.save(translation);

        // Act
        await repository.delete(translation.id);
        await repository.delete(original.id);

        // Assert
        expect(await repository.findById('TestPrivateId')).toBeUndefined();
        expect(await repository.findById('TestPrivateId-en')).toBeUndefined();
        expect(await repository.findVersion('TestPrivateId', 1)).toBeUndefined();
        expect(await repository.findCreatedBy('TestCreatorIdentity')).toEqual([]);
        // Nothing of the versions deleted comes back with a dilemma saved with the same id.
        const again = privateDilemma();
        await repository.save(again);
        expect((await repository.findById('TestPrivateId'))?.toSnapshot()).toEqual(
          again.toSnapshot(),
        );
        expect(await repository.findVersion('TestPrivateId', 2)).toBeUndefined();
      });
    });

    describe('findTranslation', () => {
      it('should find the translation of that version into that language', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(translation());

        // Act
        const found = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 1 },
          'en',
        );

        // Assert
        expect(found?.toSnapshot()).toEqual(translation().toSnapshot());
      });

      it('should find the version of the translation that translates each version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(translation());
        const original = revised();
        const retranslated = translation();
        retranslated.retranslate(
          original,
          {
            text: 'TestRetranslatedText',
            options: ['TestTranslatedOption1', 'TestTranslatedOption3', 'TestTranslatedOption4'],
            tags: [],
          },
          new FixedIdGenerator(),
        );
        await repository.save(original);
        await repository.save(retranslated);

        // Act
        const first = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 1 },
          'en',
        );
        const second = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 2 },
          'en',
        );

        // Assert
        expect(first?.text).toBe('TestTranslatedText');
        expect(second?.version).toBe(2);
        expect(second?.text).toBe('TestRetranslatedText');
      });

      it('should find the last version of the translation when several translate that version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(translation());
        const { version, ...rest } = translation().toSnapshot();
        const corrected = Dilemma.restore({
          ...rest,
          version: { ...version, number: 2, text: 'TestCorrectedText', translation: 'reviewed' },
        });
        await repository.save(corrected);

        // Act
        const found = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 1 },
          'en',
        );

        // Assert
        expect(found?.toSnapshot()).toEqual(corrected.toSnapshot());
      });

      it('should return undefined if there is no translation into that language or of that version', async () => {
        // Arrange
        const repository = await create();
        await repository.save(dilemma());
        await repository.save(translation());

        // Act
        const otherLanguage = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 1 },
          'fr',
        );
        const otherVersion = await repository.findTranslation(
          { dilemmaId: 'TestDilemmaId', version: 2 },
          'en',
        );

        // Assert
        expect(otherLanguage).toBeUndefined();
        expect(otherVersion).toBeUndefined();
      });
    });

    describe('findWithPublicPage', () => {
      it('should find each dilemma of the curated catalog with a public page, in each language, with its content', async () => {
        // Arrange
        const repository = await create();
        const original = argued(curated(1));
        const translation = argued(inEnglish(original));
        await repository.save(original);
        await repository.save(translation);

        // Act
        const found = await repository.findWithPublicPage();

        // Assert
        expect(found.map((dilemma) => dilemma.toSnapshot())).toEqual([
          original.toSnapshot(),
          translation.toSnapshot(),
        ]);
      });

      it('should leave out the dilemmas without a name or reviewed arguments, for adults, private or out of the catalog', async () => {
        // Arrange
        const repository = await create();
        await repository.save(argued(curated(1, 16, false)));
        await repository.save(curated(2));
        await repository.save(argued(curated(3, 18)));
        await repository.save(
          Dilemma.restore({ ...argued(curated(4)).toSnapshot(), visibility: 'private' }),
        );
        await repository.save(inStatus(argued(curated(5)), 'in-exploration'));
        await repository.save(inStatus(argued(curated(6)), 'withdrawn'));

        // Act
        const found = await repository.findWithPublicPage();

        // Assert
        expect(found).toEqual([]);
      });

      it('should leave out the compromising dilemmas and their translations', async () => {
        // Arrange
        const repository = await create();
        const original = argued(compromising(curated(1)));
        await repository.save(original);
        await repository.save(argued(inEnglish(original)));

        // Act
        const found = await repository.findWithPublicPage();

        // Assert
        expect(found).toEqual([]);
      });

      it('should leave out the dilemmas that are not from the curated catalog', async () => {
        // Arrange
        const repository = await create();
        await repository.save(argued(dilemma()));

        // Act
        const found = await repository.findWithPublicPage();

        // Assert
        expect(found).toEqual([]);
      });

      it('should leave out a translation without arguments, of an earlier version or of an original out of the catalog', async () => {
        // Arrange
        const repository = await create();
        const first = argued(curated(1));
        await repository.save(first);
        await repository.save(inEnglish(first));
        const second = curated(2);
        const ofTheFirstVersion = argued(inEnglish(second));
        second.revise(
          {
            text: 'TestRevisedText',
            options: second.options.map(({ id, text }) => ({ id, text })),
            category: 'honesty',
            tags: [],
            minimumAge: 16,
            type: 'standard',
            compromising: false,
            scale: 'everyday',
            fixedOrder: false,
          },
          new FixedIdGenerator(),
        );
        await repository.save(argued(second));
        await repository.save(ofTheFirstVersion);
        const third = curated(3);
        await repository.save(inStatus(argued(third), 'withdrawn'));
        await repository.save(argued(inEnglish(third)));

        // Act
        const found = await repository.findWithPublicPage();

        // Assert
        expect(found.map(({ id }) => id)).toEqual(['dlm-1', 'dlm-2']);
      });
    });

    describe('findWithdrawnFromCatalog', () => {
      it('should find the originals of the curated catalog withdrawn from it, and not their translations', async () => {
        // Arrange
        const repository = await create();
        await repository.save(argued(curated(1)));
        const withdrawn = argued(curated(2));
        withdrawn.withdraw();
        const translation = argued(inEnglish(curated(2)));
        translation.withdraw();
        await repository.save(withdrawn);
        await repository.save(translation);
        const seed = argued(dilemma());
        seed.withdraw();
        await repository.save(seed);

        // Act
        const found = await repository.findWithdrawnFromCatalog();

        // Assert
        expect(found.map((dilemma) => dilemma.toSnapshot())).toEqual([withdrawn.toSnapshot()]);
      });

      it('should leave out the withdrawn ones that never could have had a page: without a name or arguments, for adults or compromising', async () => {
        // Arrange
        const repository = await create();
        const unnamed = argued(curated(1, 16, false));
        const withoutArguments = curated(2);
        const forAdults = argued(curated(3, 18));
        const compromisingOne = argued(compromising(curated(4)));
        for (const never of [unnamed, withoutArguments, forAdults, compromisingOne]) {
          never.withdraw();
          await repository.save(never);
        }

        // Act
        const found = await repository.findWithdrawnFromCatalog();

        // Assert
        expect(found).toEqual([]);
      });
    });
  });
}
