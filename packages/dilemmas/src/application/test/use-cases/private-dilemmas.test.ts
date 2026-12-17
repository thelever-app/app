import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaRepository } from '../../../adapters/in-memory/in-memory-dilemma-repository.ts';
import { LanguageTagTranslator } from '../../../adapters/in-memory/language-tag-translator.ts';
import { ScriptedDilemmaReviewer } from '../../../adapters/in-memory/scripted-dilemma-reviewer.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { ExpiringRecentReviews } from '../../../adapters/process/expiring-recent-reviews.ts';
import { AdultsOnlyDilemmaForAMinorError } from '../../errors/adults-only-dilemma-for-a-minor.error.ts';
import { DilemmaInPlayError } from '../../errors/dilemma-in-play.error.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { DilemmaRejectedByFilterError } from '../../errors/dilemma-rejected-by-filter.error.ts';
import type { DoubtfulVersion } from '../../ports/doubtful-dilemmas.port.ts';
import type { PlayCounts, PlayedVersion } from '../../ports/played-dilemmas.port.ts';
import {
  ApproveDilemmaVersionUseCase,
  RejectDilemmaVersionUseCase,
} from '../../use-cases/decide-dilemma-version.use-cases.ts';
import { DeleteDilemmaUseCase } from '../../use-cases/delete-dilemma.use-case.ts';
import { DiscardDilemmaChangesUseCase } from '../../use-cases/discard-dilemma-changes.use-case.ts';
import { FindDilemmaFamilyUseCase } from '../../use-cases/find-dilemma-family.use-case.ts';
import { GetMyDilemmaUseCase } from '../../use-cases/get-my-dilemma.use-case.ts';
import { ListMyDilemmasUseCase } from '../../use-cases/list-my-dilemmas.use-case.ts';
import { ModerateDilemmaUseCase } from '../../use-cases/moderate-dilemma.use-case.ts';
import { PreviewDilemmaUseCase } from '../../use-cases/preview-dilemma.use-case.ts';
import { SaveDilemmaUseCase } from '../../use-cases/save-dilemma.use-case.ts';

const LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'];
const AT = new Date('2026-12-16T10:00:00Z');
const REASON = { rule: 'offensive-content', facts: 'TestFacts', termsSection: '4.2' };

function setUp() {
  const repository = new InMemoryDilemmaRepository();
  const reviewer = new ScriptedDilemmaReviewer();
  const recentReviews = new ExpiringRecentReviews(() => 0);
  const translator = new LanguageTagTranslator();
  const idGenerator = new SequentialIdGenerator('TestId');
  const doubtful: DoubtfulVersion[] = [];
  const emptied: string[][] = [];
  const inPlay = new Set<string>();
  const reported = new Set<string>();
  /** What the use cases did inside a transaction, and what outside. */
  const steps: { readonly step: string; readonly inTransaction: boolean }[] = [];
  let inTransaction = false;
  const rounds = {
    emptyRoundsWith: async (ids: readonly string[]) => {
      emptied.push([...ids]);
    },
    anyInPlay: async (ids: readonly string[]) => ids.some((id) => inPlay.has(id)),
  };
  const counts: { value: PlayCounts; asked: PlayedVersion[][] } = {
    value: { games: 0, answers: 0, reactions: [], currentAnswers: [] },
    asked: [],
  };
  const ports = {
    repository,
    reviewer,
    recentReviews,
    translator: {
      translate: (...args: Parameters<LanguageTagTranslator['translate']>) => {
        steps.push({ step: 'translate', inTransaction });
        return translator.translate(...args);
      },
    },
    idGenerator,
    doubtful: {
      send: async (version: DoubtfulVersion) => {
        steps.push({ step: 'send', inTransaction });
        doubtful.push(version);
      },
    },
    transaction: async <T>(work: () => Promise<T>): Promise<T> => {
      inTransaction = true;
      try {
        return await work();
      } finally {
        inTransaction = false;
      }
    },
    clock: { now: () => AT },
    languages: LANGUAGES,
  };
  const save = new SaveDilemmaUseCase(ports);
  return {
    repository,
    reviewer,
    doubtful,
    emptied,
    inPlay,
    reported,
    steps,
    counts,
    preview: new PreviewDilemmaUseCase(reviewer, recentReviews),
    save: (change: object = {}) =>
      save.execute({
        identity: 'TestAna',
        text: 'TestQuestion',
        options: [{ text: 'TestYes' }, { text: 'TestNo' }],
        readerLanguage: 'es',
        underEighteen: false,
        ...change,
      }),
    approve: new ApproveDilemmaVersionUseCase(ports),
    reject: new RejectDilemmaVersionUseCase(repository),
    discard: new DiscardDilemmaChangesUseCase(repository),
    remove: new DeleteDilemmaUseCase({
      repository,
      reports: { anyReported: async (ids) => ids.some((id) => reported.has(id)) },
      rounds,
    }),
    list: new ListMyDilemmasUseCase(repository),
    moderate: new ModerateDilemmaUseCase(repository, LANGUAGES, rounds),
    get: new GetMyDilemmaUseCase(repository, {
      countsOf: async (current) => {
        counts.asked.push([...current]);
        return counts.value;
      },
    }),
  };
}

const REJECTION = { facts: { es: 'TestFacts', fr: 'fr: TestFacts' }, rule: '4.2', decidedAt: AT };

describe('PreviewDilemmaUseCase', () => {
  it('should give what the filter says and how it classified the dilemma', async () => {
    // Arrange
    const { preview, reviewer } = setUp();
    reviewer.next({ classification: { category: 'loyalty', minimumAge: 18 } });

    // Act
    const output = await preview.execute({
      identity: 'TestAna',
      text: 'TestQuestion',
      options: ['TestYes', 'TestNo'],
      readerLanguage: 'es',
      underEighteen: false,
    });

    // Assert
    expect(output).toMatchObject({
      verdict: 'approved',
      reasons: [],
      classification: { category: 'loyalty', minimumAge: 18, language: 'es' },
      adultsOnlyForAMinor: false,
    });
  });

  it('should say a player under 18 cannot save a dilemma for adults only', async () => {
    // Arrange
    const { preview, reviewer } = setUp();
    reviewer.next({ classification: { minimumAge: 18 } });

    // Act
    const output = await preview.execute({
      identity: 'TestAna',
      text: 'TestQuestion',
      options: ['TestYes', 'TestNo'],
      readerLanguage: 'es',
      underEighteen: true,
    });

    // Assert
    expect(output.adultsOnlyForAMinor).toBe(true);
  });
});

describe('SaveDilemmaUseCase', () => {
  it('should save a private dilemma of the player, approved, translated into every other language', async () => {
    // Arrange
    const { save, repository } = setUp();

    // Act
    const { dilemmaId, status } = await save();

    // Assert
    expect(status).toBe('approved');
    const dilemma = await repository.findById(dilemmaId);
    expect(dilemma?.isPrivateOf('TestAna')).toBe(true);
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(translations.map(({ language }) => language).sort()).toEqual([
      'ca',
      'de',
      'en',
      'fr',
      'it',
      'pt',
    ]);
    expect(translations.every((translation) => translation.translation === 'automatic')).toBe(true);
    expect(translations.every((translation) => translation.isPrivateOf('TestAna'))).toBe(true);
  });

  it('should translate it before the transaction that keeps it, and send a doubtful one in it', async () => {
    // Arrange
    const { save, reviewer, repository, steps } = setUp();
    const approved = await save();
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    const dilemma = (await repository.findById(approved.dilemmaId))!;

    // Act
    await save({
      dilemmaId: approved.dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Assert
    expect(steps).toEqual([
      { step: 'translate', inTransaction: false },
      { step: 'send', inTransaction: true },
    ]);
  });

  it('should keep the dilemma and its translations in the transaction', async () => {
    // Arrange: a transaction that keeps nothing.
    const { repository, reviewer } = setUp();
    const save = new SaveDilemmaUseCase({
      repository,
      reviewer,
      recentReviews: new ExpiringRecentReviews(() => 0),
      translator: new LanguageTagTranslator(),
      doubtful: { send: async () => {} },
      transaction: async () => {
        throw new Error('TestRolledBack');
      },
      idGenerator: new SequentialIdGenerator('TestId'),
      clock: { now: () => AT },
      languages: LANGUAGES,
    });

    // Act & Assert
    await expect(
      save.execute({
        identity: 'TestAna',
        text: 'TestQuestion',
        options: [{ text: 'TestYes' }, { text: 'TestNo' }],
        readerLanguage: 'es',
        underEighteen: false,
      }),
    ).rejects.toThrow('TestRolledBack');
    expect(await repository.findCreatedBy('TestAna')).toEqual([]);
  });

  it('should keep what the preview showed instead of asking the filter again', async () => {
    // Arrange
    const { save, preview, reviewer } = setUp();
    reviewer.next({ classification: { category: 'loyalty' } });
    await preview.execute({
      identity: 'TestAna',
      text: 'TestQuestion',
      options: ['TestYes', 'TestNo'],
      readerLanguage: 'es',
      underEighteen: false,
    });

    // Act
    const { dilemmaId } = await save();

    // Assert
    expect(reviewer.reviewed).toHaveLength(1);
    expect(dilemmaId).toBeDefined();
  });

  it('should save nothing the filter rejects, and give its reasons', async () => {
    // Arrange
    const { save, reviewer, list } = setUp();
    reviewer.next({ verdict: 'rejected', reasons: [REASON] });

    // Act
    const act = save();

    // Assert
    await expect(act).rejects.toThrow(DilemmaRejectedByFilterError);
    await expect(act).rejects.toMatchObject({ reasons: [REASON] });
    expect(await list.execute({ identity: 'TestAna' })).toEqual([]);
  });

  it('should not save a dilemma for adults only of a player under 18', async () => {
    // Arrange
    const { save, reviewer } = setUp();
    reviewer.next({ classification: { minimumAge: 18 } });

    // Act
    const act = save({ underEighteen: true });

    // Assert
    await expect(act).rejects.toThrow(AdultsOnlyDilemmaForAMinorError);
  });

  it('should leave a doubtful dilemma in review and send it to the curation team', async () => {
    // Arrange
    const { save, reviewer, doubtful, repository } = setUp();
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });

    // Act
    const { dilemmaId, status } = await save();

    // Assert
    expect(status).toBe('in-review');
    expect(doubtful).toEqual([
      {
        dilemmaId,
        version: 1,
        reasons: [{ rule: 'offensive-content', facts: 'TestFacts' }],
        language: 'es',
        identity: 'TestAna',
        flaggedAt: AT,
      },
    ]);
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(translations.every(({ status: of }) => of === 'in-review')).toBe(true);
  });

  it('should keep the language the filter read the dilemma in', async () => {
    // Arrange
    const { save, reviewer, repository } = setUp();
    reviewer.next({ classification: { language: 'fr' } });

    // Act
    const { dilemmaId } = await save();

    // Assert
    expect((await repository.findById(dilemmaId))?.language).toBe('fr');
  });

  it('should make a new version, translated again, when the filter approves the changes', async () => {
    // Arrange
    const { save, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;

    // Act
    const output = await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Assert
    expect(output).toMatchObject({ changed: true, status: 'approved', changesInReview: false });
    expect((await repository.findById(dilemmaId))?.version).toBe(2);
    const [translation] = await repository.findTranslationsOf(dilemmaId);
    expect(translation?.text).toMatch(/TestChanged/);
  });

  it('should keep doubtful changes in review while games play the version before', async () => {
    // Arrange
    const { save, repository, reviewer, doubtful } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });

    // Act
    const output = await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Assert
    expect(output).toMatchObject({ status: 'approved', changesInReview: true });
    const saved = await repository.findById(dilemmaId);
    expect(saved?.text).toBe('TestQuestion');
    expect(saved?.pending?.text).toBe('TestChanged');
    expect(doubtful.map(({ version }) => version)).toEqual([2]);
  });

  it('should change nothing without changes', async () => {
    // Arrange
    const { save, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;

    // Act
    const output = await save({
      dilemmaId,
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Assert
    expect(output.changed).toBe(false);
  });

  it('should not let a player change a dilemma of another', async () => {
    // Arrange
    const { save } = setUp();
    const { dilemmaId } = await save();

    // Act
    const act = save({ dilemmaId, identity: 'TestLuis', text: 'TestChanged' });

    // Assert
    await expect(act).rejects.toThrow(DilemmaNotFoundError);
  });
});

describe('The decision of the curation team on a doubtful version', () => {
  it('should approve a dilemma in review in every language', async () => {
    // Arrange
    const { save, reviewer, approve, repository } = setUp();
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    const { dilemmaId } = await save();

    // Act
    const approved = await approve.execute({ dilemmaId, version: 1 });

    // Assert
    expect(approved).toBe(true);
    expect((await repository.findById(dilemmaId))?.status).toBe('approved');
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(translations.every(({ status }) => status === 'approved')).toBe(true);
  });

  it('should play changes approved, translated then', async () => {
    // Arrange
    const { save, reviewer, approve, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Act
    await approve.execute({ dilemmaId, version: 2 });

    // Assert
    expect((await repository.findById(dilemmaId))?.text).toBe('TestChanged');
    const [translation] = await repository.findTranslationsOf(dilemmaId);
    expect(translation?.text).toMatch(/TestChanged/);
    expect(translation?.status).toBe('approved');
  });

  it('should leave a dilemma never approved rejected, in every language, with the reasons', async () => {
    // Arrange
    const { save, reviewer, reject, repository, get } = setUp();
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    const { dilemmaId } = await save();

    // Act
    await reject.execute({ dilemmaId, version: 1, rejection: REJECTION });

    // Assert
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(translations.every(({ status }) => status === 'rejected')).toBe(true);
    const mine = await get.execute({ identity: 'TestAna', dilemmaId, readerLanguage: 'fr' });
    expect(mine.status).toBe('rejected');
    expect(mine.rejection).toEqual({ facts: 'fr: TestFacts', rule: '4.2', decidedAt: AT });
  });

  it('should discard changes rejected, and keep playing the version before', async () => {
    // Arrange
    const { save, reviewer, reject, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Act
    await reject.execute({ dilemmaId, version: 2, rejection: REJECTION });

    // Assert
    const saved = await repository.findById(dilemmaId);
    expect(saved?.pending).toBeUndefined();
    expect(saved?.text).toBe('TestQuestion');
    expect(saved?.status).toBe('approved');
  });

  it('should do nothing with a version that no longer waits', async () => {
    // Arrange
    const { approve } = setUp();

    // Act & Assert
    expect(await approve.execute({ dilemmaId: 'TestNone', version: 1 })).toBe(false);
  });
});

describe('DiscardDilemmaChangesUseCase', () => {
  it('should drop the changes in review', async () => {
    // Arrange
    const { save, reviewer, discard, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Act
    await discard.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect((await repository.findById(dilemmaId))?.pending).toBeUndefined();
  });
});

describe('DeleteDilemmaUseCase', () => {
  it('should delete the dilemma with its translations and empty the rounds that had them', async () => {
    // Arrange
    const { save, remove, repository, emptied } = setUp();
    const { dilemmaId } = await save();
    const translations = await repository.findTranslationsOf(dilemmaId);

    // Act
    await remove.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect(await repository.findById(dilemmaId)).toBeUndefined();
    expect(await repository.findTranslationsOf(dilemmaId)).toEqual([]);
    expect(emptied).toEqual([[...translations.map(({ id }) => id), dilemmaId]]);
  });

  it('should not delete a dilemma a game of an open room plays, nor empty its rounds', async () => {
    // Arrange: the game plays a translation of it.
    const { save, remove, repository, emptied, inPlay } = setUp();
    const { dilemmaId } = await save();
    const [translation] = await repository.findTranslationsOf(dilemmaId);
    inPlay.add(translation!.id);

    // Act & Assert
    await expect(remove.execute({ identity: 'TestAna', dilemmaId })).rejects.toThrow(
      DilemmaInPlayError,
    );
    expect(await repository.findById(dilemmaId)).toBeDefined();
    expect(await repository.findById(translation!.id)).toBeDefined();
    expect(emptied).toEqual([]);
  });

  it('should not erase the dilemmas of a player while a game plays one, so it is tried again', async () => {
    // Arrange
    const { save, remove, inPlay } = setUp();
    const { dilemmaId } = await save();
    inPlay.add(dilemmaId);

    // Act & Assert
    await expect(remove.deleteAllOf('TestAna')).rejects.toThrow(DilemmaInPlayError);
  });

  it('should withdraw a dilemma someone reported even while a game plays it, which keeps it', async () => {
    // Arrange
    const { save, remove, repository, reported, inPlay } = setUp();
    const { dilemmaId } = await save();
    reported.add(dilemmaId);
    inPlay.add(dilemmaId);

    // Act
    await remove.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    expect((await repository.findById(dilemmaId))?.status).toBe('withdrawn');
  });

  it('should withdraw a dilemma someone reported and leave it of nobody', async () => {
    // Arrange
    const { save, remove, repository, reported, list } = setUp();
    const { dilemmaId } = await save();
    reported.add(dilemmaId);

    // Act
    await remove.execute({ identity: 'TestAna', dilemmaId });

    // Assert
    const kept = await repository.findById(dilemmaId);
    expect(kept?.status).toBe('withdrawn');
    expect(kept?.creator).toEqual({ type: 'unlinked-player' });
    expect(await list.execute({ identity: 'TestAna' })).toEqual([]);
  });
});

describe('ListMyDilemmasUseCase', () => {
  it('should put first the rejected dilemmas, then those in review, then the rest', async () => {
    // Arrange
    const { save, reviewer, reject, list } = setUp();
    const approved = await save({ text: 'TestApproved' });
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    const inReview = await save({ text: 'TestInReview' });
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    const rejected = await save({ text: 'TestRejected' });
    await reject.execute({ dilemmaId: rejected.dilemmaId, version: 1, rejection: REJECTION });

    // Act
    const mine = await list.execute({ identity: 'TestAna' });

    // Assert
    expect(mine.map(({ dilemmaId, status }) => [dilemmaId, status])).toEqual([
      [rejected.dilemmaId, 'rejected'],
      [inReview.dilemmaId, 'in-review'],
      [approved.dilemmaId, 'private'],
    ]);
  });
});

describe('GetMyDilemmaUseCase', () => {
  it('should give games and answers of every version, its top reactions and no vote split below 20 answers', async () => {
    // Arrange
    const { save, get, counts, repository } = setUp();
    const { dilemmaId } = await save();
    counts.value = {
      games: 4,
      answers: 19,
      reactions: [
        { reaction: 'TestA', count: 1 },
        { reaction: 'TestB', count: 5 },
        { reaction: 'TestC', count: 3 },
        { reaction: 'TestD', count: 2 },
      ],
      currentAnswers: Array.from({ length: 19 }, (_, index) => index % 2),
    };

    // Act
    const mine = await get.execute({ identity: 'TestAna', dilemmaId, readerLanguage: 'es' });

    // Assert
    expect(mine.statistics).toEqual({
      games: 4,
      answers: 19,
      topReactions: [
        { reaction: 'TestB', count: 5 },
        { reaction: 'TestC', count: 3 },
        { reaction: 'TestD', count: 2 },
      ],
      voteSplit: null,
    });
    const translations = await repository.findTranslationsOf(dilemmaId);
    expect(counts.asked[0]).toHaveLength(translations.length + 1);
  });

  it('should give the vote split of the current version from 20 answers', async () => {
    // Arrange
    const { save, get, counts } = setUp();
    const { dilemmaId } = await save();
    counts.value = {
      games: 4,
      answers: 25,
      reactions: [],
      currentAnswers: [
        ...Array.from({ length: 15 }, () => 0),
        ...Array.from({ length: 10 }, () => 1),
      ],
    };

    // Act
    const mine = await get.execute({ identity: 'TestAna', dilemmaId, readerLanguage: 'es' });

    // Assert
    expect(mine.statistics.voteSplit).toEqual({ answers: 20, percentages: [75, 25] });
  });

  it('should give the changes in review apart', async () => {
    // Arrange
    const { save, get, reviewer, repository } = setUp();
    const { dilemmaId } = await save();
    const dilemma = (await repository.findById(dilemmaId))!;
    reviewer.next({ verdict: 'doubtful', reasons: [REASON] });
    await save({
      dilemmaId,
      text: 'TestChanged',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
    });

    // Act
    const mine = await get.execute({ identity: 'TestAna', dilemmaId, readerLanguage: 'es' });

    // Assert
    expect(mine.text).toBe('TestQuestion');
    expect(mine.changesInReview?.text).toBe('TestChanged');
  });
});

describe('ModerateDilemmaUseCase with a private dilemma', () => {
  it('should withdraw the original and every translation of a reported translation', async () => {
    // Arrange
    const { save, moderate, repository } = setUp();
    const { dilemmaId } = await save();
    const [reported, ...others] = await repository.findTranslationsOf(dilemmaId);

    // Act
    await moderate.execute({ dilemmaId: reported!.id, action: 'withdraw' });

    // Assert
    for (const id of [dilemmaId, reported!.id, ...others.map(({ id }) => id)]) {
      expect((await repository.findById(id))?.status).toBe('withdrawn');
    }
  });

  it('should hide the whole family while the team decides', async () => {
    // Arrange
    const { save, moderate, repository } = setUp();
    const { dilemmaId } = await save();
    const [translation] = await repository.findTranslationsOf(dilemmaId);

    // Act
    await moderate.execute({ dilemmaId, action: 'hide' });

    // Assert
    expect((await repository.findById(translation!.id))?.status).toBe('hidden-by-reports');
  });

  it('should empty the rounds of the open rooms with any of the family, hidden or withdrawn', async () => {
    // Arrange
    const { save, moderate, repository, emptied } = setUp();
    const hidden = await save({ text: 'TestHidden' });
    const withdrawn = await save({ text: 'TestWithdrawn' });
    const familyOf = async (dilemmaId: string) =>
      [dilemmaId, ...(await repository.findTranslationsOf(dilemmaId)).map(({ id }) => id)].sort();

    // Act
    await moderate.execute({ dilemmaId: hidden.dilemmaId, action: 'hide' });
    await moderate.execute({ dilemmaId: withdrawn.dilemmaId, action: 'withdraw' });

    // Assert
    expect(emptied.map((ids) => [...ids].sort())).toEqual([
      await familyOf(hidden.dilemmaId),
      await familyOf(withdrawn.dilemmaId),
    ]);
  });

  it('should leave the rounds alone when it restores a dilemma', async () => {
    // Arrange
    const { save, moderate, emptied } = setUp();
    const { dilemmaId } = await save();
    await moderate.execute({ dilemmaId, action: 'hide' });
    emptied.length = 0;

    // Act
    await moderate.execute({ dilemmaId, action: 'restore' });

    // Assert
    expect(emptied).toEqual([]);
  });

  it('should show its creator the statement of reasons of the team', async () => {
    // Arrange
    const { save, moderate, get } = setUp();
    const { dilemmaId } = await save();

    // Act
    await moderate.execute({ dilemmaId, action: 'withdraw', statement: REJECTION });

    // Assert
    const mine = await get.execute({ identity: 'TestAna', dilemmaId, readerLanguage: 'fr' });
    expect(mine.status).toBe('withdrawn');
    expect(mine.rejection).toEqual({ facts: 'fr: TestFacts', rule: '4.2', decidedAt: AT });
  });
});

describe('FindDilemmaFamilyUseCase', () => {
  it('should give the original and every translation of a translation of a private dilemma', async () => {
    // Arrange
    const { save, repository } = setUp();
    const { dilemmaId } = await save();
    const translations = await repository.findTranslationsOf(dilemmaId);
    const find = new FindDilemmaFamilyUseCase(repository, LANGUAGES);

    // Act
    const family = await find.execute(translations[0]!.id);

    // Assert
    expect([...family].sort()).toEqual([dilemmaId, ...translations.map(({ id }) => id)].sort());
  });
});
