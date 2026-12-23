import { describe, expect, it } from 'vitest';
import { InMemoryCatalogQueries } from '../../../adapters/in-memory/in-memory-catalog-queries.ts';
import { InMemoryDilemmaRepository } from '../../../adapters/in-memory/in-memory-dilemma-repository.ts';
import { InMemoryWorldResultRepository } from '../../../adapters/in-memory/in-memory-world-result-repository.ts';
import { Dilemma, type DilemmaStatus } from '../../../domain/entities/dilemma.ts';
import type { Category } from '../../../domain/vos/category.vo.ts';
import { FixedIdGenerator } from '../../../domain/test/support/fixed-id-generator.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { DilemmaOnlyForAdultsError } from '../../errors/dilemma-only-for-adults.error.ts';
import type {
  CountedDilemma,
  LikesAndAnswers,
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PlayerLike,
} from '../../ports/played-dilemmas.port.ts';
import { ExploreCatalogUseCase } from '../../use-cases/explore-catalog.use-case.ts';
import { GetCatalogDilemmaUseCase } from '../../use-cases/get-catalog-dilemma.use-case.ts';
import { GetDilemmaPreviewUseCase } from '../../use-cases/get-dilemma-preview.use-case.ts';
import { GetMyDilemmaUseCase } from '../../use-cases/get-my-dilemma.use-case.ts';
import { ListMyDilemmasUseCase } from '../../use-cases/list-my-dilemmas.use-case.ts';
import { LikeableFromCatalogUseCase } from '../../use-cases/likeable-from-catalog.use-case.ts';
import { VoteAloneUseCase } from '../../use-cases/vote-alone.use-case.ts';

/** What Partida says of the games and the likes, as each test sets it. */
class ScriptedPlayedDilemmas implements PlayedDilemmas {
  counts: PlayCounts = { games: 0, answers: 0, reactions: [], currentAnswers: [] };
  /** What a single dilemma counts, when asked alone; `counts` for the rest. */
  readonly countsOfOne = new Map<string, PlayCounts>();
  readonly countsAsked: PlayedVersion[][] = [];
  readonly likesAndAnswers = new Map<string, Omit<LikesAndAnswers, 'dilemmaId'>>();
  readonly likes = new Map<string, PlayerLike[]>();
  readonly counted: CountedDilemma[] = [];

  async countsOf(current: readonly PlayedVersion[]): Promise<PlayCounts> {
    this.countsAsked.push([...current]);
    const [only, ...others] = current;
    return (only && others.length === 0 && this.countsOfOne.get(only.dilemmaId)) || this.counts;
  }

  async likesAndAnswersOf(
    dilemmas: readonly CountedDilemma[],
  ): Promise<readonly LikesAndAnswers[]> {
    this.counted.push(...dilemmas);
    return dilemmas.map(({ dilemmaId }) => ({
      dilemmaId,
      ...(this.likesAndAnswers.get(dilemmaId) ?? { gameLikes: 0, catalogLikes: 0, answers: 0 }),
    }));
  }

  async likesOf(identity: string): Promise<readonly PlayerLike[]> {
    return this.likes.get(identity) ?? [];
  }
}

interface Facts {
  readonly language?: string;
  readonly status?: DilemmaStatus;
  readonly visibility?: 'public' | 'private';
  readonly creator?: string;
  readonly minimumAge?: 16 | 18;
  readonly compromising?: boolean;
  readonly category?: Category;
  readonly text?: string;
  /** The original it translates, at its first version. */
  readonly translationOf?: string;
}

/** A dilemma of two options with those facts: of the curation team, public and in the catalog unless given. */
function dilemma(id: string, facts: Facts = {}): Dilemma {
  const { version, ...snapshot } = Dilemma.create(
    {
      text: facts.text ?? `TestText ${id}`,
      language: facts.language ?? 'es',
      options: ['TestOptionA', 'TestOptionB'],
      category: facts.category ?? 'honesty',
      tags: ['testtag'],
      minimumAge: facts.minimumAge ?? 16,
      type: 'standard',
      compromising: facts.compromising ?? false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(id, `${id}OptionA`, `${id}OptionB`, `${id}PublicId`),
  ).toSnapshot();
  return Dilemma.restore({
    ...snapshot,
    visibility: facts.visibility ?? 'public',
    creator: facts.creator ? { type: 'player', identity: facts.creator } : snapshot.creator,
    version: {
      ...version,
      status: facts.status ?? 'in-catalog',
      ...(facts.translationOf && {
        translationOf: { dilemmaId: facts.translationOf, version: 1 },
        translation: 'automatic' as const,
      }),
    },
  });
}

async function setUp(...dilemmas: Dilemma[]) {
  const repository = new InMemoryDilemmaRepository();
  for (const saved of dilemmas) await repository.save(saved);
  const played = new ScriptedPlayedDilemmas();
  const worldResults = new InMemoryWorldResultRepository();
  return {
    repository,
    played,
    worldResults,
    likeable: new LikeableFromCatalogUseCase(repository),
    explore: new ExploreCatalogUseCase(
      new InMemoryCatalogQueries(repository, played),
      repository,
      played,
    ),
    getCatalogDilemma: new GetCatalogDilemmaUseCase(repository, played, worldResults),
    voteAlone: new VoteAloneUseCase(repository, worldResults),
    preview: new GetDilemmaPreviewUseCase(repository),
    listMine: new ListMyDilemmasUseCase(repository, played, 50),
    getMine: new GetMyDilemmaUseCase(repository, played, worldResults, 50),
  };
}

const IN_SPANISH = { language: 'es', underEighteen: false, size: 20 } as const;

describe('LikeableFromCatalogUseCase', () => {
  it('should let a player like a public dilemma of the general catalog', async () => {
    // Arrange
    const { likeable } = await setUp(dilemma('TestDilemma'));

    // Act & Assert
    expect(await likeable.execute({ dilemmaId: 'TestDilemma', identity: 'TestAnaIdentity' })).toBe(
      1,
    );
  });

  it.each([
    ['one the player created', dilemma('TestDilemma', { creator: 'TestAnaIdentity' })],
    ['a private one', dilemma('TestDilemma', { visibility: 'private', creator: 'TestLuis' })],
    ['one withdrawn', dilemma('TestDilemma', { status: 'withdrawn' })],
    ['one in exploration', dilemma('TestDilemma', { status: 'in-exploration' })],
  ])('should not let a player like %s from the catalog', async (_case, found) => {
    // Arrange
    const { likeable } = await setUp(found);

    // Act & Assert
    expect(await likeable.execute({ dilemmaId: 'TestDilemma', identity: 'TestAnaIdentity' })).toBe(
      null,
    );
    expect(await likeable.execute({ dilemmaId: 'TestMissing', identity: 'TestAnaIdentity' })).toBe(
      null,
    );
  });
});

describe('ExploreCatalogUseCase', () => {
  it('should give the dilemmas of the general catalog in the language, the best rated first and then by number', async () => {
    // Arrange
    const { explore, played } = await setUp(
      dilemma('dlm-1'),
      dilemma('dlm-2'),
      dilemma('dlm-3'),
      dilemma('dlm-3-en', { language: 'en', translationOf: 'dlm-3' }),
      dilemma('dlm-4', { status: 'in-exploration' }),
      dilemma('dlm-5', { language: 'en' }),
    );
    played.likesAndAnswers.set('dlm-2', { gameLikes: 10, catalogLikes: 0, answers: 30 });
    // Its translation counts for it: 5 + 7 likes over 30 players, rated above dlm-2.
    played.likesAndAnswers.set('dlm-3', { gameLikes: 5, catalogLikes: 0, answers: 15 });
    played.likesAndAnswers.set('dlm-3-en', { gameLikes: 7, catalogLikes: 0, answers: 15 });

    // Act
    const { dilemmas, next } = await explore.execute({ ...IN_SPANISH, order: 'best' });

    // Assert
    expect(dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-3', 'dlm-2', 'dlm-1']);
    expect(next).toBeUndefined();
  });

  it('should say how many dilemmas match in every page, and of how many categories', async () => {
    // Arrange
    const { explore } = await setUp(
      dilemma('dlm-1'),
      dilemma('dlm-2', { category: 'loyalty' }),
      dilemma('dlm-3', { category: 'loyalty' }),
    );

    // Act
    const page = await explore.execute({ ...IN_SPANISH, order: 'best', size: 1 });

    // Assert
    expect(page.dilemmas).toHaveLength(1);
    expect(page.total).toBe(3);
    expect(page.categories).toBe(2);
  });

  it('should give the same dilemmas in the newest, the last created first', async () => {
    // Arrange
    const { explore, played } = await setUp(
      dilemma('dlm-1'),
      dilemma('dlm-2'),
      dilemma('dlm-3'),
      dilemma('dlm-4', { status: 'in-exploration' }),
    );
    played.likesAndAnswers.set('dlm-1', { gameLikes: 10, catalogLikes: 0, answers: 10 });

    // Act
    const best = await explore.execute({ ...IN_SPANISH, order: 'best' });
    const newest = await explore.execute({ ...IN_SPANISH, order: 'newest' });

    // Assert
    expect(best.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-1', 'dlm-2', 'dlm-3']);
    expect(newest.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-3', 'dlm-2', 'dlm-1']);
    expect(newest.total).toBe(best.total);
  });

  it('should give only the dilemmas of the filters the player put', async () => {
    // Arrange
    const { explore } = await setUp(
      dilemma('dlm-1', { category: 'loyalty' }),
      dilemma('dlm-2', { category: 'justice', minimumAge: 18 }),
      dilemma('dlm-3', { category: 'loyalty', minimumAge: 18, compromising: true }),
      dilemma('dlm-4', { category: 'loyalty', minimumAge: 18 }),
      dilemma('dlm-5', { minimumAge: 18 }),
    );

    // Act
    const page = await explore.execute({
      ...IN_SPANISH,
      order: 'best',
      categories: ['loyalty', 'justice'],
      content: { age: 'adults-only', compromising: 'no' },
      playedIds: ['dlm-4'],
    });

    // Assert
    expect(page.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-2']);
    expect(page.total).toBe(1);
  });

  it('should give no dilemma for adults to someone under 18, even if they ask only for those', async () => {
    // Arrange
    const { explore } = await setUp(dilemma('dlm-1'), dilemma('dlm-2', { minimumAge: 18 }));

    // Act
    const page = await explore.execute({
      ...IN_SPANISH,
      underEighteen: true,
      order: 'newest',
      content: { age: 'adults-only', compromising: 'any' },
    });

    // Assert
    expect(page).toEqual({ dilemmas: [], total: 0, categories: 0 });
  });

  it('should mark only the likes of the current version of a dilemma of a player, and of any of one of the curated catalog', async () => {
    // Arrange
    const { explore, played } = await setUp(
      dilemma('TestOfAPlayer', { creator: 'TestLuis' }),
      dilemma('TestOfAnother', { creator: 'TestLuis' }),
      dilemma('dlm-1'),
    );
    played.likes.set('TestAnaIdentity', [
      { dilemmaId: 'TestOfAPlayer', version: 2, givenIn: 'game' },
      { dilemmaId: 'TestOfAnother', version: 1, givenIn: 'game' },
      { dilemmaId: 'dlm-1', version: 2, givenIn: 'game' },
    ]);

    // Act
    const { dilemmas } = await explore.execute({
      ...IN_SPANISH,
      identity: 'TestAnaIdentity',
      order: 'best',
    });

    // Assert
    expect(new Map(dilemmas.map(({ dilemmaId, liked }) => [dilemmaId, liked]))).toEqual(
      new Map([
        ['TestOfAPlayer', null],
        ['TestOfAnother', 'game'],
        ['dlm-1', 'game'],
      ]),
    );
  });

  it('should give what a row shows of each dilemma, compromising ones included, with its marks for the player', async () => {
    // Arrange
    const { explore, played } = await setUp(
      dilemma('dlm-1', { compromising: true, minimumAge: 18 }),
      dilemma('dlm-2', { creator: 'TestAnaIdentity' }),
      dilemma('dlm-3'),
    );
    played.likes.set('TestAnaIdentity', [
      { dilemmaId: 'dlm-1', version: 1, givenIn: 'catalog' },
      { dilemmaId: 'dlm-3', version: 1, givenIn: 'game' },
    ]);

    // Act
    const { dilemmas } = await explore.execute({
      ...IN_SPANISH,
      identity: 'TestAnaIdentity',
      order: 'best',
    });

    // Assert
    expect(dilemmas).toEqual([
      {
        dilemmaId: 'dlm-1',
        originalId: 'dlm-1',
        publicId: 'dlm-1PublicId',
        text: 'TestText dlm-1',
        category: 'honesty',
        tags: ['testtag'],
        minimumAge: 18,
        compromising: true,
        hasGap: false,
        optionCount: 2,
        own: false,
        liked: 'catalog',
      },
      expect.objectContaining({ dilemmaId: 'dlm-2', own: true, liked: null }),
      expect.objectContaining({ dilemmaId: 'dlm-3', own: false, liked: 'game' }),
    ]);
  });

  it('should leave out the dilemmas for adults for a player under 18', async () => {
    // Arrange
    const { explore } = await setUp(dilemma('dlm-1', { minimumAge: 18 }), dilemma('dlm-2'));

    // Act
    const { dilemmas } = await explore.execute({
      ...IN_SPANISH,
      underEighteen: true,
      order: 'best',
    });

    // Assert
    expect(dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-2']);
  });

  it('should give only the dilemmas of the categories and the text searched', async () => {
    // Arrange
    const { explore } = await setUp(
      dilemma('dlm-1', { category: 'life-and-death', text: 'Tu hermano te pide' }),
      dilemma('dlm-2', { category: 'life-and-death' }),
      dilemma('dlm-3', { text: 'Tu hermano te pide' }),
    );

    // Act
    const { dilemmas } = await explore.execute({
      ...IN_SPANISH,
      order: 'best',
      categories: ['life-and-death'],
      text: 'hermano',
    });

    // Assert
    expect(dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-1']);
  });

  it('should give the dilemmas in pages, each after where the one before ended', async () => {
    // Arrange
    const { explore } = await setUp(dilemma('dlm-1'), dilemma('dlm-2'), dilemma('dlm-3'));

    // Act
    const first = await explore.execute({ ...IN_SPANISH, order: 'best', size: 2 });
    const second = await explore.execute({
      ...IN_SPANISH,
      order: 'best',
      size: 2,
      after: first.next!,
    });

    // Assert
    expect(first.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-1', 'dlm-2']);
    expect(second.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-3']);
    expect(second.next).toBeUndefined();
  });

  it('should go on after where the page before ended when that dilemma left the list', async () => {
    // Arrange
    const { explore, repository } = await setUp(
      dilemma('dlm-1'),
      dilemma('dlm-2'),
      dilemma('dlm-3'),
    );
    const first = await explore.execute({ ...IN_SPANISH, order: 'best', size: 2 });
    await repository.save(dilemma('dlm-2', { status: 'withdrawn' }));

    // Act
    const second = await explore.execute({
      ...IN_SPANISH,
      order: 'best',
      size: 2,
      after: first.next!,
    });

    // Assert
    expect(second.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-3']);
  });

  it('should not repeat a dilemma that rose above where the page before ended', async () => {
    // Arrange
    const { explore, played } = await setUp(dilemma('dlm-1'), dilemma('dlm-2'), dilemma('dlm-3'));
    const first = await explore.execute({ ...IN_SPANISH, order: 'best', size: 2 });
    played.likesAndAnswers.set('dlm-2', { gameLikes: 10, catalogLikes: 0, answers: 10 });

    // Act
    const second = await explore.execute({
      ...IN_SPANISH,
      order: 'best',
      size: 2,
      after: first.next!,
    });

    // Assert
    expect(second.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['dlm-3']);
  });

  it('should go on in the newest from where the page before ended', async () => {
    // Arrange
    const { explore, repository } = await setUp(
      dilemma('dlm-1'),
      dilemma('dlm-2'),
      dilemma('dlm-3'),
    );
    const first = await explore.execute({ ...IN_SPANISH, order: 'newest', size: 2 });
    const [, last] = first.dilemmas;
    await repository.save(dilemma(last!.dilemmaId, { status: 'withdrawn' }));

    // Act
    const second = await explore.execute({
      ...IN_SPANISH,
      order: 'newest',
      size: 2,
      after: first.next!,
    });

    // Assert
    expect(second.dilemmas).toHaveLength(1);
    expect(first.dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toContain(
      second.dilemmas[0]!.dilemmaId,
    );
  });

  it('should say which original its creator manages an own translation from', async () => {
    // Arrange
    const { explore } = await setUp(
      dilemma('dlm-1', { language: 'en', creator: 'TestAnaIdentity' }),
      dilemma('dlm-1-es', { translationOf: 'dlm-1', creator: 'TestAnaIdentity' }),
    );

    // Act
    const { dilemmas } = await explore.execute({
      ...IN_SPANISH,
      identity: 'TestAnaIdentity',
      order: 'best',
    });

    // Assert
    expect(dilemmas).toEqual([
      expect.objectContaining({ dilemmaId: 'dlm-1-es', own: true, originalId: 'dlm-1' }),
    ]);
  });
});

describe('GetCatalogDilemmaUseCase', () => {
  it('should show how the dilemma and its translations are doing, never how people voted it', async () => {
    // Arrange
    const { getCatalogDilemma, played, worldResults } = await setUp(
      dilemma('dlm-1', { creator: 'TestLuisIdentity' }),
      dilemma('dlm-1-en', { language: 'en', translationOf: 'dlm-1', creator: 'TestLuisIdentity' }),
    );
    played.counts = {
      games: 4,
      answers: 30,
      reactions: [
        { reaction: '😂', count: 2 },
        { reaction: '🔥', count: 7 },
        { reaction: '😮', count: 5 },
        { reaction: '❤️', count: 1 },
      ],
      currentAnswers: [0, 1, 1],
    };
    played.likesAndAnswers.set('dlm-1', { gameLikes: 3, catalogLikes: 1, answers: 20 });
    played.likesAndAnswers.set('dlm-1-en', { gameLikes: 1, catalogLikes: 0, answers: 10 });
    played.likes.set('TestAnaIdentity', [
      { dilemmaId: 'dlm-1-en', version: 1, givenIn: 'catalog' },
    ]);
    await worldResults.countVote('TestMartaIdentity', {
      dilemmaId: 'dlm-1',
      version: 1,
      position: 0,
    });
    await worldResults.countVote('TestPabloIdentity', {
      dilemmaId: 'dlm-1',
      version: 1,
      position: 1,
    });

    // Act
    const found = await getCatalogDilemma.execute({
      publicId: 'dlm-1-enPublicId',
      identity: 'TestAnaIdentity',
      underEighteen: false,
    });

    // Assert
    expect(found).toEqual({
      dilemmaId: 'dlm-1-en',
      publicId: 'dlm-1-enPublicId',
      language: 'en',
      text: 'TestText dlm-1-en',
      options: [
        { optionId: 'dlm-1-enOptionA', text: 'TestOptionA' },
        { optionId: 'dlm-1-enOptionB', text: 'TestOptionB' },
      ],
      category: 'honesty',
      tags: ['testtag'],
      minimumAge: 16,
      compromising: false,
      hasGap: false,
      status: 'in-catalog',
      own: false,
      byTheCurationTeam: false,
      liked: 'catalog',
      statistics: {
        games: 4,
        answers: 32,
        likes: 5,
        topReactions: [
          { reaction: '🔥', count: 7 },
          { reaction: '😮', count: 5 },
          { reaction: '😂', count: 2 },
        ],
      },
    });
    expect(played.countsAsked).toEqual([
      [
        { dilemmaId: 'dlm-1', version: 1 },
        { dilemmaId: 'dlm-1-en', version: 1 },
      ],
    ]);
  });

  it('should tell its creator it is theirs', async () => {
    // Arrange
    const { getCatalogDilemma } = await setUp(dilemma('dlm-1', { creator: 'TestAnaIdentity' }));

    // Act
    const found = await getCatalogDilemma.execute({
      publicId: 'dlm-1PublicId',
      identity: 'TestAnaIdentity',
      underEighteen: false,
    });

    // Assert
    expect(found.own).toBe(true);
  });

  it.each([
    ['a private one', dilemma('dlm-1', { visibility: 'private', creator: 'TestLuisIdentity' })],
    ['one withdrawn', dilemma('dlm-1', { status: 'withdrawn' })],
    ['one in exploration', dilemma('dlm-1', { status: 'in-exploration' })],
  ])('should not find %s', async (_case, found) => {
    // Arrange
    const { getCatalogDilemma } = await setUp(found);

    // Act & Assert
    await expect(
      getCatalogDilemma.execute({ publicId: 'dlm-1PublicId', underEighteen: false }),
    ).rejects.toThrow(DilemmaNotFoundError);
  });

  it('should not show a dilemma for adults to a player under 18', async () => {
    // Arrange
    const { getCatalogDilemma } = await setUp(dilemma('dlm-1', { minimumAge: 18 }));

    // Act & Assert
    await expect(
      getCatalogDilemma.execute({ publicId: 'dlm-1PublicId', underEighteen: true }),
    ).rejects.toThrow(DilemmaOnlyForAdultsError);
  });
});

describe('Voting alone from the catalog', () => {
  it('should count the vote alone of a player of 18 or over to a dilemma for adults or compromising', async () => {
    // Arrange
    const { voteAlone, preview, worldResults } = await setUp(
      dilemma('dlm-1', { minimumAge: 18, compromising: true }),
    );
    const fromCatalog = { underEighteen: false };

    // Act
    const shown = await preview.execute({ publicId: 'dlm-1PublicId', fromCatalog });
    await voteAlone.execute({
      identity: 'TestAnaIdentity',
      publicId: 'dlm-1PublicId',
      optionId: 'dlm-1OptionB',
      fromCatalog,
    });

    // Assert
    expect(shown.dilemmaId).toBe('dlm-1');
    expect(await worldResults.answersOf('dlm-1', 1)).toBe(1);
  });

  it('should not let a player under 18 vote alone a dilemma for adults', async () => {
    // Arrange
    const { voteAlone, preview } = await setUp(dilemma('dlm-1', { minimumAge: 18 }));
    const fromCatalog = { underEighteen: true };

    // Act & Assert
    await expect(preview.execute({ publicId: 'dlm-1PublicId', fromCatalog })).rejects.toThrow(
      DilemmaOnlyForAdultsError,
    );
    await expect(
      voteAlone.execute({
        identity: 'TestAnaIdentity',
        publicId: 'dlm-1PublicId',
        optionId: 'dlm-1OptionA',
        fromCatalog,
      }),
    ).rejects.toThrow(DilemmaOnlyForAdultsError);
  });

  it('should not let anyone vote alone a dilemma with the gap', async () => {
    // Arrange
    const { voteAlone, preview } = await setUp(
      dilemma('dlm-1', { text: 'Alguien del grupo, {gap}, te pide' }),
    );
    const fromCatalog = { underEighteen: false };

    // Act & Assert
    await expect(preview.execute({ publicId: 'dlm-1PublicId', fromCatalog })).rejects.toThrow(
      DilemmaNotFoundError,
    );
    await expect(
      voteAlone.execute({
        identity: 'TestAnaIdentity',
        publicId: 'dlm-1PublicId',
        optionId: 'dlm-1OptionA',
        fromCatalog,
      }),
    ).rejects.toThrow(DilemmaNotFoundError);
  });
});

describe('The public dilemmas of their creator', () => {
  it('should list them apart from the private ones, with their status in the catalog', async () => {
    // Arrange
    const { listMine } = await setUp(
      dilemma('dlm-private', { visibility: 'private', status: 'approved', creator: 'TestAna' }),
      dilemma('dlm-public', { creator: 'TestAna' }),
      dilemma('dlm-exploring', { status: 'in-exploration', creator: 'TestAna' }),
      dilemma('dlm-other', { creator: 'TestLuis' }),
    );

    // Act
    const mine = await listMine.execute({ identity: 'TestAna' });

    // Assert
    expect(
      mine.map(({ dilemmaId, visibility, status }) => [dilemmaId, visibility, status]),
    ).toEqual([
      ['dlm-private', 'private', 'private'],
      ['dlm-exploring', 'public', 'in-exploration'],
      ['dlm-public', 'public', 'in-catalog'],
    ]);
  });

  it('should give the games and the likes of a public one in every language, and none of a private one', async () => {
    // Arrange
    const { listMine, played } = await setUp(
      dilemma('dlm-private', { visibility: 'private', status: 'approved', creator: 'TestAna' }),
      dilemma('dlm-public', { creator: 'TestAna' }),
      dilemma('dlm-public-en', { language: 'en', translationOf: 'dlm-public', creator: 'TestAna' }),
    );
    played.counts = { games: 7, answers: 30, reactions: [], currentAnswers: [] };
    played.likesAndAnswers.set('dlm-public', { gameLikes: 3, catalogLikes: 1, answers: 20 });
    played.likesAndAnswers.set('dlm-public-en', { gameLikes: 2, catalogLikes: 0, answers: 10 });

    // Act
    const mine = await listMine.execute({ identity: 'TestAna' });

    // Assert
    expect(mine.map(({ dilemmaId, tags, figures }) => [dilemmaId, tags, figures])).toEqual([
      ['dlm-private', ['testtag'], null],
      ['dlm-public', ['testtag'], { games: 7, likes: 6 }],
    ]);
  });

  it('should show its creator how it is doing in each language, with its likes', async () => {
    // Arrange
    const { getMine, played, worldResults } = await setUp(
      dilemma('dlm-1', { creator: 'TestAna' }),
      dilemma('dlm-1-en', { language: 'en', translationOf: 'dlm-1', creator: 'TestAna' }),
    );
    played.counts = {
      games: 5,
      answers: 33,
      reactions: [{ reaction: '🔥', count: 3 }],
      currentAnswers: Array.from({ length: 33 }, (_, index) => index % 2),
    };
    played.countsOfOne.set('dlm-1', {
      games: 3,
      answers: 20,
      reactions: [{ reaction: '🔥', count: 2 }],
      currentAnswers: [],
    });
    played.countsOfOne.set('dlm-1-en', {
      games: 2,
      answers: 13,
      reactions: [{ reaction: '🔥', count: 1 }],
      currentAnswers: [],
    });
    played.likesAndAnswers.set('dlm-1', { gameLikes: 3, catalogLikes: 1, answers: 20 });
    played.likesAndAnswers.set('dlm-1-en', { gameLikes: 1, catalogLikes: 0, answers: 13 });
    await worldResults.countVote('TestMarta', { dilemmaId: 'dlm-1', version: 1, position: 0 });

    // Act
    const mine = await getMine.execute({
      identity: 'TestAna',
      dilemmaId: 'dlm-1',
      readerLanguage: 'es',
    });

    // Assert
    expect(mine.visibility).toBe('public');
    expect(mine.status).toBe('in-catalog');
    expect(mine.statistics).toEqual({
      games: 5,
      answers: 34,
      topReactions: [{ reaction: '🔥', count: 3 }],
      voteSplit: { answers: 20, percentages: [50, 50] },
      byLanguage: [
        {
          language: 'es',
          games: 3,
          answers: 20,
          likes: 4,
          topReactions: [{ reaction: '🔥', count: 2 }],
        },
        {
          language: 'en',
          games: 2,
          answers: 13,
          likes: 1,
          topReactions: [{ reaction: '🔥', count: 1 }],
        },
      ],
    });
  });

  it('should not open a public dilemma of someone else', async () => {
    // Arrange
    const { getMine } = await setUp(dilemma('dlm-1', { creator: 'TestLuis' }));

    // Act & Assert
    await expect(
      getMine.execute({ identity: 'TestAna', dilemmaId: 'dlm-1', readerLanguage: 'es' }),
    ).rejects.toThrow(DilemmaNotFoundError);
  });
});
