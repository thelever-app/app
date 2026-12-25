import { describe, expect, it } from 'vitest';
import { Dilemma } from '../../../domain/entities/dilemma.ts';
import { DilemmaNotPublishableError } from '../../../domain/errors/dilemma-not-publishable.error.ts';
import { CreatorBlockedError } from '../../errors/creator-blocked.error.ts';
import { DailyLimitReachedError } from '../../errors/daily-limit-reached.error.ts';
import { DilemmaChangedMeanwhileError } from '../../errors/dilemma-changed-meanwhile.error.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { DilemmaRejectedByFilterError } from '../../errors/dilemma-rejected-by-filter.error.ts';
import { PublishingOnlyForAdultsError } from '../../errors/publishing-only-for-adults.error.ts';
import { TranslationChangesTheDilemmaError } from '../../errors/translation-changes-the-dilemma.error.ts';
import { AT, REASON, REJECTION, SAVES_A_DAY, setUp } from '../support/my-dilemmas.ts';

type SetUp = ReturnType<typeof setUp>;

const DOUBTFUL = { verdict: 'doubtful', reasons: [REASON] } as const;
const REJECTED = { verdict: 'rejected', reasons: [REASON] } as const;

/** A dilemma the player saved and published, in exploration in every language. */
async function published({ save, publish }: Pick<SetUp, 'save' | 'publish'>): Promise<string> {
  const { dilemmaId } = await save();
  await publish(dilemmaId);
  return dilemmaId;
}

/** Changes its text, and keeps its options. */
async function change(
  { save, repository }: Pick<SetUp, 'save' | 'repository'>,
  dilemmaId: string,
  text = 'TestChanged',
) {
  const { options } = (await repository.findById(dilemmaId))!;
  return save({ dilemmaId, text, options: options.map(({ id, text: of }) => ({ id, text: of })) });
}

/** Players of the current version of the dilemma, and likes given in a game. */
async function play(
  { repository, rated }: Pick<SetUp, 'repository' | 'rated'>,
  dilemmaId: string,
  answers: number,
  gameLikes: number,
): Promise<void> {
  const { version } = (await repository.findById(dilemmaId))!;
  rated.set(`${dilemmaId} ${version}`, { answers, gameLikes });
}

describe('PublishDilemmaUseCase', () => {
  it('should put a dilemma the filter approves in exploration, in every language', async () => {
    // Arrange
    const { save, publish, repository, doubtful } = setUp();
    const { dilemmaId } = await save();

    // Act
    const { status } = await publish(dilemmaId);

    // Assert
    expect(status).toBe('in-exploration');
    const dilemma = await repository.findById(dilemmaId);
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(translations).toHaveLength(6);
    for (const member of [dilemma!, ...translations]) {
      expect([member.visibility, member.status]).toEqual(['public', 'in-exploration']);
    }
    expect(doubtful).toEqual([]);
  });

  it('should review the dilemma and each of its translations', async () => {
    // Arrange
    const { save, publish, reviewer } = setUp();
    const { dilemmaId } = await save();
    reviewer.reviewed.length = 0;

    // Act
    await publish(dilemmaId);

    // Assert
    expect(reviewer.reviewed.map(({ text }) => text).sort()).toEqual([
      'TestQuestion',
      'ca: TestQuestion',
      'de: TestQuestion',
      'en: TestQuestion',
      'fr: TestQuestion',
      'it: TestQuestion',
      'pt: TestQuestion',
    ]);
  });

  it('should leave private one the filter rejects, and give its reasons', async () => {
    // Arrange
    const { save, publish, reviewer, repository } = setUp();
    const { dilemmaId } = await save();
    reviewer.next(REJECTED);

    // Act
    const act = publish(dilemmaId);

    // Assert
    await expect(act).rejects.toThrow(DilemmaRejectedByFilterError);
    await expect(act).rejects.toMatchObject({ reasons: [REASON] });
    const dilemma = await repository.findById(dilemmaId);
    expect([dilemma?.visibility, dilemma?.status]).toEqual(['private', 'approved']);
  });

  it('should send one the filter doubts to the curation team, private and in play meanwhile', async () => {
    // Arrange
    const { save, publish, reviewer, repository, doubtful } = setUp();
    const { dilemmaId } = await save();
    reviewer.next(DOUBTFUL);

    // Act
    const { status } = await publish(dilemmaId);

    // Assert
    expect(status).toBe('in-review');
    const dilemma = await repository.findById(dilemmaId);
    expect([dilemma?.visibility, dilemma?.status]).toEqual(['private', 'approved']);
    expect(doubtful).toEqual([
      {
        dilemmaId,
        version: 1,
        purpose: 'publication',
        reasons: [{ rule: 'offensive-content', facts: 'TestFacts' }],
        language: 'es',
        identity: 'TestAna',
        flaggedAt: AT,
      },
    ]);
  });

  it('should send one about someone in the group to the curation team, even if the filter approves it', async () => {
    // Arrange
    const { save, publish, doubtful } = setUp();
    const { dilemmaId } = await save({ text: 'TestQuestion about {gap}' });

    // Act
    const { status } = await publish(dilemmaId);

    // Assert
    expect(status).toBe('in-review');
    expect(doubtful.map(({ purpose, reasons }) => [purpose, reasons])).toEqual([
      ['publication', []],
    ]);
  });

  it.each([
    ['for older players', { minimumAge: 18 as const }],
    ['more compromising', { compromising: true }],
  ])(
    'should send to the curation team one the filter now reads as %s',
    async (_case, classification) => {
      // Arrange
      const { save, publish, reviewer } = setUp();
      const { dilemmaId } = await save();
      reviewer.next({ classification });

      // Act
      const { status } = await publish(dilemmaId);

      // Assert
      expect(status).toBe('in-review');
    },
  );

  it('should send a translation the filter does not approve to the curation team, and publish the rest', async () => {
    // Arrange
    const { save, publish, reviewer, repository, doubtful, translationInto } = setUp();
    const { dilemmaId } = await save();
    reviewer.when('de: ', REJECTED);

    // Act
    const { status } = await publish(dilemmaId);

    // Assert
    expect(status).toBe('in-exploration');
    const german = await translationInto('de', dilemmaId);
    expect(german.status).toBe('in-review');
    expect((await translationInto('fr', dilemmaId)).status).toBe('in-exploration');
    expect((await repository.findById(dilemmaId))?.status).toBe('in-exploration');
    expect(doubtful).toMatchObject([
      { dilemmaId: german.id, version: german.version, purpose: 'translation', language: 'es' },
    ]);
  });

  it('should send to the curation team a translation about someone in the group when its original is not', async () => {
    // Arrange
    const { save, publish, repository, doubtful, translationInto } = setUp();
    const { dilemmaId } = await save();
    const snapshot = (await translationInto('de', dilemmaId)).toSnapshot();
    await repository.save(
      Dilemma.restore({
        ...snapshot,
        version: { ...snapshot.version, text: 'TestFrage about {gap}' },
      }),
    );

    // Act
    await publish(dilemmaId);

    // Assert
    const german = await translationInto('de', dilemmaId);
    expect(german.status).toBe('in-review');
    expect(doubtful).toMatchObject([{ dilemmaId: german.id, purpose: 'translation' }]);
  });

  it('should save nothing if its creator deleted it while the filter answered', async () => {
    // Arrange
    const { save, publish, repository, reviewer, remove } = setUp();
    const { dilemmaId } = await save();
    const review = reviewer.review.bind(reviewer);
    reviewer.review = async (content) => {
      await remove.execute({ identity: 'TestAna', dilemmaId });
      reviewer.review = review;
      return review(content);
    };

    // Act & Assert
    await expect(publish(dilemmaId)).rejects.toThrow(DilemmaChangedMeanwhileError);
    expect(await repository.findById(dilemmaId)).toBeUndefined();
  });

  it('should not publish a dilemma of a player under 18', async () => {
    // Arrange
    const { save, publish, repository } = setUp();
    const { dilemmaId } = await save();

    // Act
    const act = publish(dilemmaId, { underEighteen: true });

    // Assert
    await expect(act).rejects.toThrow(PublishingOnlyForAdultsError);
    expect((await repository.findById(dilemmaId))?.visibility).toBe('private');
  });

  it('should not publish a dilemma of another player', async () => {
    // Arrange
    const { save, publish } = setUp();
    const { dilemmaId } = await save();

    // Act & Assert
    await expect(publish(dilemmaId, { identity: 'TestLuis' })).rejects.toThrow(
      DilemmaNotFoundError,
    );
  });

  it('should not publish one that waits for the curation team', async () => {
    // Arrange
    const { save, publish, reviewer } = setUp();
    const { dilemmaId } = await save();
    reviewer.next(DOUBTFUL);
    await publish(dilemmaId);

    // Act & Assert
    await expect(publish(dilemmaId)).rejects.toThrow(DilemmaNotPublishableError);
  });

  it('should count as a save of the day', async () => {
    // Arrange
    const { save, publish } = setUp();
    const { dilemmaId } = await save();
    for (let saved = 1; saved < SAVES_A_DAY; saved += 1) {
      await save({ text: `TestQuestion${saved}` });
    }

    // Act & Assert
    await expect(publish(dilemmaId)).rejects.toThrow(DailyLimitReachedError);
  });
});

describe('A publication in review', () => {
  async function inReview(context: SetUp): Promise<string> {
    const { dilemmaId } = await context.save();
    context.reviewer.next(DOUBTFUL);
    await context.publish(dilemmaId);
    return dilemmaId;
  }

  it('should enter the exploration in every language once the curation team approves it', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await inReview(context);

    // Act
    const decided = await context.approve.execute({ dilemmaId, version: 1 });

    // Assert
    expect(decided).toBe(true);
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-exploration');
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('in-exploration');
  });

  it('should leave in review a translation the filter does not approve, and approve it apart', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await inReview(context);
    context.reviewer.when('de: ', DOUBTFUL);
    await context.approve.execute({ dilemmaId, version: 1 });
    const german = await context.translationInto('de', dilemmaId);
    expect(german.status).toBe('in-review');
    expect(context.doubtful.at(-1)).toMatchObject({
      dilemmaId: german.id,
      purpose: 'translation',
      identity: 'TestAna',
    });

    // Act
    await context.approve.execute({ dilemmaId: german.id, version: german.version });

    // Assert
    expect((await context.translationInto('de', dilemmaId)).status).toBe('in-exploration');
  });

  it('should stay private and in play in every language once rejected, with the reasons for its creator', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await inReview(context);

    // Act
    await context.reject.execute({ dilemmaId, version: 1, rejection: REJECTION });

    // Assert
    const mine = await context.get.execute({
      identity: 'TestAna',
      dilemmaId,
      readerLanguage: 'fr',
    });
    expect(mine).toMatchObject({
      visibility: 'private',
      status: 'publication-rejected',
      canBePublished: false,
      rejection: { facts: 'fr: TestFacts', rule: '4.2' },
    });
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('approved');
  });

  it('should no longer wait once its creator cancels it, and may be published again', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await inReview(context);

    // Act
    await context.cancel.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect(await context.approve.execute({ dilemmaId, version: 1 })).toBe(false);
    expect((await context.publish(dilemmaId)).status).toBe('in-exploration');
  });
});

describe('Changes in a public dilemma', () => {
  it('should go back to the exploration with a new version, translated again', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const before = (await context.repository.findById(dilemmaId))!.version;

    // Act
    const output = await change(context, dilemmaId);

    // Assert
    expect(output).toMatchObject({ status: 'in-exploration', changesInReview: false });
    const dilemma = await context.repository.findById(dilemmaId);
    expect([dilemma?.version, dilemma?.text]).toEqual([before + 1, 'TestChanged']);
    const french = await context.translationInto('fr', dilemmaId);
    expect([french.text, french.status]).toEqual(['fr: TestChanged', 'in-exploration']);
  });

  it('should wait for the curation team when the filter doubts them, with the public version in play', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    context.reviewer.next(DOUBTFUL);

    // Act
    const output = await change(context, dilemmaId);

    // Assert
    expect(output).toMatchObject({ status: 'in-exploration', changesInReview: true });
    expect((await context.repository.findById(dilemmaId))?.text).toBe('TestQuestion');
    expect(context.doubtful).toMatchObject([{ dilemmaId, version: 3, purpose: 'public-changes' }]);
  });

  it('should wait for the curation team when they are about someone in the group', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);

    // Act
    const output = await change(context, dilemmaId, 'TestQuestion about {gap}');

    // Assert
    expect(output.changesInReview).toBe(true);
    expect(context.doubtful).toMatchObject([{ dilemmaId, purpose: 'public-changes', reasons: [] }]);
  });

  it('should be public in every language once the curation team approves them', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    context.reviewer.next(DOUBTFUL);
    await change(context, dilemmaId);

    // Act
    await context.approve.execute({ dilemmaId, version: 3 });

    // Assert
    const french = await context.translationInto('fr', dilemmaId);
    expect((await context.repository.findById(dilemmaId))?.text).toBe('TestChanged');
    expect([french.text, french.status]).toEqual(['fr: TestChanged', 'in-exploration']);
  });

  it('should be discarded by its creator while they wait', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    context.reviewer.next(DOUBTFUL);
    await change(context, dilemmaId);

    // Act
    await context.discard.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect((await context.repository.findById(dilemmaId))?.pending).toBeUndefined();
  });
});

describe('MakeDilemmaPrivateUseCase', () => {
  it('should take it out of the exploration in every language, and out of the rounds that had it', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);

    // Act
    await context.makePrivate.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    const family = [
      (await context.repository.findById(dilemmaId))!,
      ...(await context.repository.findTranslationsOf(dilemmaId)),
    ];
    for (const member of family) {
      expect([member.visibility, member.status]).toEqual(['private', 'approved']);
    }
    expect(context.emptied).toEqual([family.map(({ id }) => id)]);
  });

  it('should keep its version when it is published again without changes, and so its likes', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const { version } = (await context.repository.findById(dilemmaId))!;
    await context.makePrivate.execute({ identity: 'TestAna', dilemmaId });

    // Act
    await context.publish(dilemmaId);

    // Assert
    const dilemma = await context.repository.findById(dilemmaId);
    expect([dilemma?.version, dilemma?.status]).toEqual([version, 'in-exploration']);
  });

  it('should change nothing in one already private, nor empty its rounds', async () => {
    // Arrange
    const { save, makePrivate, emptied } = setUp();
    const { dilemmaId } = await save();

    // Act
    await makePrivate.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect(emptied).toEqual([]);
  });
});

describe('Deleting a public dilemma', () => {
  it('should withdraw it in every language, with its versions kept for the games that played them', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    context.inPlay.add(dilemmaId);

    // Act
    await context.remove.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    const dilemma = await context.repository.findById(dilemmaId);
    expect([dilemma?.status, dilemma?.creator]).toEqual(['withdrawn', { type: 'unlinked-player' }]);
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('withdrawn');
    expect(context.emptied).toHaveLength(1);
    expect(await context.list.execute({ identity: 'TestAna' })).toEqual([]);
  });

  it('should leave the public ones where they are, without their author, when the player deletes their data', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const { dilemmaId: privateId } = await context.save({ text: 'TestPrivate' });

    // Act
    await context.remove.deleteAllOf('TestAna');

    // Assert
    const french = await context.translationInto('fr', dilemmaId);
    for (const member of [(await context.repository.findById(dilemmaId))!, french]) {
      expect([member.status, member.creator]).toEqual([
        'in-exploration',
        { type: 'unlinked-player' },
      ]);
    }
    expect(await context.repository.findById(privateId)).toBeUndefined();
  });
});

describe('CorrectTranslationUseCase', () => {
  it('should keep the correction, reviewed, and publish it as it is', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();

    // Act
    await context.correct(dilemmaId);

    // Assert
    await context.publish(dilemmaId);
    const french = await context.translationInto('fr', dilemmaId);
    expect([french.text, french.translation, french.status]).toEqual([
      'TestQuestion en français',
      'reviewed',
      'in-exploration',
    ]);
  });

  it('should mark one reviewed as it is without asking the filter', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    const french = await context.translationInto('fr', dilemmaId);
    const asked = context.reviewer.reviewed.length;

    // Act
    await context.correct(dilemmaId, {
      text: french.text,
      options: french.options.map(({ text }) => text),
    });

    // Assert
    expect((await context.translationInto('fr', dilemmaId)).translation).toBe('reviewed');
    expect(context.reviewer.reviewed).toHaveLength(asked);
  });

  it.each([
    ['rejects', REJECTED],
    ['doubts', DOUBTFUL],
  ])('should keep the automatic one when the filter %s the correction', async (_case, review) => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    context.reviewer.next(review);

    // Act & Assert
    await expect(context.correct(dilemmaId)).rejects.toThrow(DilemmaRejectedByFilterError);
    expect((await context.translationInto('fr', dilemmaId)).translation).toBe('automatic');
  });

  it('should not keep a correction for older players than the original', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    context.reviewer.next({ classification: { minimumAge: 18 } });

    // Act & Assert
    await expect(context.correct(dilemmaId)).rejects.toThrow(TranslationChangesTheDilemmaError);
  });

  it('should not make it about someone in the group if the original is not, without asking the filter', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    const asked = context.reviewer.reviewed.length;

    // Act & Assert
    await expect(context.correct(dilemmaId, { text: 'TestQuestion sur {gap}' })).rejects.toThrow(
      TranslationChangesTheDilemmaError,
    );
    expect(context.reviewer.reviewed).toHaveLength(asked);
  });

  it('should play again one the curation team rejected, and publish it with its dilemma', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    context.reviewer.when('fr: ', DOUBTFUL);
    await context.publish(dilemmaId);
    const waiting = await context.translationInto('fr', dilemmaId);
    await context.reject.execute({
      dilemmaId: waiting.id,
      version: waiting.version,
      rejection: REJECTION,
    });
    await context.makePrivate.execute({ identity: 'TestAna', dilemmaId });

    // Act
    await context.correct(dilemmaId);

    // Assert
    const corrected = await context.translationInto('fr', dilemmaId);
    expect([corrected.status, corrected.rejection]).toEqual(['approved', undefined]);
    await context.publish(dilemmaId);
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('in-exploration');
  });

  it('should not correct a translation of a public dilemma, nor one into a language it has not', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    await expect(context.correct(dilemmaId, { language: 'es' })).rejects.toThrow(
      DilemmaNotFoundError,
    );
    await context.publish(dilemmaId);

    // Act & Assert
    await expect(context.correct(dilemmaId)).rejects.toThrow(DilemmaNotFoundError);
  });
});

describe('EvaluateExplorationUseCase', () => {
  it('should put in the general catalog, in every language, one that 50 players have played and one liked, whatever the language', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const french = await context.translationInto('fr', dilemmaId);
    await play(context, dilemmaId, 30, 0);
    await play(context, french.id, 20, 1);

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 1 });
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-catalog');
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('in-catalog');
  });

  it('should ask for the same like however many players have played it', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 5000, 1);

    // Act & Assert
    expect(await context.evaluate.execute()).toEqual({ entered: 1 });
  });

  it('should count a like given from the catalog as any other', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const { version } = (await context.repository.findById(dilemmaId))!;
    context.rated.set(`${dilemmaId} ${version}`, { answers: 50, catalogLikes: 1 });

    // Act & Assert
    expect(await context.evaluate.execute()).toEqual({ entered: 1 });
  });

  it('should keep in exploration, in every language, one nobody liked, and in the rounds that have it', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 50, 0);

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 0 });
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-exploration');
    expect((await context.translationInto('fr', dilemmaId)).status).toBe('in-exploration');
    expect(context.emptied).toEqual([]);
  });

  it('should not count the likes of its creator, in any language', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const french = await context.translationInto('fr', dilemmaId);
    await play(context, dilemmaId, 50, 1);
    await play(context, french.id, 10, 1);
    context.liked.set(
      'TestAna',
      [(await context.repository.findById(dilemmaId))!, french].map(({ id, version }) => ({
        dilemmaId: id,
        version,
        givenIn: 'game',
      })),
    );

    // Act & Assert
    expect(await context.evaluate.execute()).toEqual({ entered: 0 });
    await play(context, french.id, 11, 2);
    expect(await context.evaluate.execute()).toEqual({ entered: 1 });
  });

  it('should count the like of another when its creator only liked an earlier version', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    const { version } = (await context.repository.findById(dilemmaId))!;
    context.liked.set('TestAna', [{ dilemmaId, version, givenIn: 'game' }]);
    await change(context, dilemmaId);
    await play(context, dilemmaId, 50, 1);

    // Act & Assert
    expect(await context.evaluate.execute()).toEqual({ entered: 1 });
  });

  it('should put in the general catalog one that stayed, once someone likes it', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 50, 0);
    await context.evaluate.execute();
    await play(context, dilemmaId, 100, 1);

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 1 });
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-catalog');
  });

  it('should evaluate one without its author as any other', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 50, 0);
    await context.remove.deleteAllOf('TestAna');

    // Act & Assert
    await context.evaluate.execute();
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-exploration');
    await play(context, dilemmaId, 50, 1);
    await context.evaluate.execute();
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-catalog');
  });

  it('should leave for the next time one its creator changes meanwhile, and evaluate the rest', async () => {
    // Arrange
    const context = setUp();
    const changing = await published(context);
    const other = await published(context);
    await play(context, changing, 50, 50);
    await play(context, other, 50, 50);
    const find = context.repository.findTranslationsOf.bind(context.repository);
    context.repository.findTranslationsOf = async (id) => {
      context.repository.findTranslationsOf = find;
      await change(context, changing);
      return find(id);
    };

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 1 });
    expect((await context.repository.findById(changing))?.text).toBe('TestChanged');
    expect((await context.repository.findById(changing))?.status).toBe('in-exploration');
    expect((await context.repository.findById(other))?.status).toBe('in-catalog');
  });

  it('should keep in exploration one fewer than 50 players have played', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 49, 49);

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 0 });
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-exploration');
  });

  it('should count nothing of the version before the changes', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 50, 50);
    await change(context, dilemmaId);

    // Act
    const output = await context.evaluate.execute();

    // Assert
    expect(output).toEqual({ entered: 0 });
  });
});

describe('How its creator sees a dilemma they published', () => {
  it('should say its status and how many likes it has', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await play(context, dilemmaId, 14, 5);

    // Act
    const [listed] = await context.list.execute({ identity: 'TestAna' });

    // Assert
    expect(listed).toMatchObject({ status: 'in-exploration', figures: { likes: 5 } });
  });

  it('should say which translation waits for the curation team', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId } = await context.save();
    context.reviewer.when('de: ', DOUBTFUL);
    await context.publish(dilemmaId);

    // Act
    const { translations } = await context.get.execute({
      identity: 'TestAna',
      dilemmaId,
      readerLanguage: 'es',
    });

    // Assert
    expect(translations.filter(({ review }) => review !== null)).toEqual([
      {
        language: 'de',
        text: 'de: TestQuestion',
        options: ['de: TestYes', 'de: TestNo'],
        translation: 'automatic',
        review: 'in-review',
      },
    ]);
  });

  it('should put first what needs them: not published, then in review, then out of the exploration', async () => {
    // Arrange
    const context = setUp();
    const left = await published(context);
    const leaving = (await context.repository.findById(left))!;
    leaving.leaveExploration();
    await context.repository.save(leaving);
    const { dilemmaId: plain } = await context.save({ text: 'TestPlain' });
    const { dilemmaId: waiting } = await context.save({ text: 'TestWaiting' });
    context.reviewer.next(DOUBTFUL);
    await context.publish(waiting);
    const { dilemmaId: refused } = await context.save({ text: 'TestRefused' });
    context.reviewer.next(DOUBTFUL);
    await context.publish(refused);
    await context.reject.execute({ dilemmaId: refused, version: 1, rejection: REJECTION });

    // Act
    const mine = await context.list.execute({ identity: 'TestAna' });

    // Assert
    expect(mine.map(({ dilemmaId, status }) => [dilemmaId, status])).toEqual([
      [refused, 'publication-rejected'],
      [waiting, 'publication-in-review'],
      [left, 'out-of-exploration'],
      [plain, 'private'],
    ]);
  });
});

describe('A blocked creator', () => {
  async function blocked(context: SetUp): Promise<string> {
    const dilemmaId = await published(context);
    const identity = await context.block.execute({ dilemmaId, reasons: REJECTION });
    expect(identity).toBe('TestAna');
    return dilemmaId;
  }

  it('should neither create, preview, change, publish nor correct dilemmas, and read why', async () => {
    // Arrange
    const context = setUp();
    const { dilemmaId: privateId } = await context.save({ text: 'TestPrivate' });
    const dilemmaId = await blocked(context);

    // Act & Assert
    for (const act of [
      () => context.save({ text: 'TestAnother' }),
      () => context.preview(),
      () => change(context, dilemmaId),
      () => context.publish(privateId),
      () => context.correct(privateId),
    ]) {
      await expect(act()).rejects.toThrow(CreatorBlockedError);
    }
    expect(await context.blockOf.execute('TestAna')).toEqual(REJECTION);
  });

  it('should keep their public dilemmas where they are', async () => {
    // Arrange
    const context = setUp();

    // Act
    const dilemmaId = await blocked(context);

    // Assert
    expect((await context.repository.findById(dilemmaId))?.status).toBe('in-exploration');
  });

  it('should create again once unblocked', async () => {
    // Arrange
    const context = setUp();
    await blocked(context);

    // Act
    await context.unblock.execute('TestAna');

    // Assert
    expect((await context.save({ text: 'TestAnother' })).status).toBe('approved');
    expect(await context.blockOf.execute('TestAna')).toBeNull();
  });

  it('should be nobody for a dilemma without its author', async () => {
    // Arrange
    const context = setUp();
    const dilemmaId = await published(context);
    await context.remove.deleteAllOf('TestAna');

    // Act & Assert
    expect(await context.block.execute({ dilemmaId, reasons: REJECTION })).toBeNull();
  });
});
