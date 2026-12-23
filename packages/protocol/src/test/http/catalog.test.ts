import { describe, expect, it } from 'vitest';
import {
  CatalogDilemmaResponseDto,
  ExploreCatalogQueryDto,
  ExploreCatalogResponseDto,
  LikeFromCatalogRequestDto,
  ReportFromCatalogRequestDto,
  SearchCatalogRequestDto,
} from '../../http/catalog.ts';

describe('ExploreCatalogQueryDto', () => {
  it('should read the categories separated by commas', () => {
    // Act
    const query = ExploreCatalogQueryDto.parse({
      language: 'es',
      order: 'best',
      q: 'hermano',
      categories: 'honesty,loyalty',
    });

    // Assert
    expect(query).toEqual({
      language: 'es',
      order: 'best',
      q: 'hermano',
      categories: ['honesty', 'loyalty'],
    });
  });

  it('should need the language of the dilemmas shown', () => {
    // Act & Assert
    expect(ExploreCatalogQueryDto.safeParse({}).success).toBe(false);
  });

  it('should reject a category it does not know', () => {
    // Act & Assert
    expect(
      ExploreCatalogQueryDto.safeParse({ language: 'es', categories: 'honesty,gossip' }).success,
    ).toBe(false);
  });

  it('should reject an order it does not know', () => {
    // Act & Assert
    expect(ExploreCatalogQueryDto.safeParse({ language: 'es', order: 'oldest' }).success).toBe(
      false,
    );
  });
});

describe('SearchCatalogRequestDto', () => {
  it('should read the filters the player put, and the dilemmas they played', () => {
    // Arrange
    const search = {
      language: 'es',
      order: 'newest',
      q: 'hermano',
      categories: ['honesty', 'loyalty'],
      content: { age: 'adults-only', compromising: 'no' },
      playedDilemmaIds: ['dilemma-1'],
      after: 'TestCursor',
    };

    // Act & Assert
    expect(SearchCatalogRequestDto.parse(search)).toEqual(search);
  });

  it('should need only the language and the order', () => {
    // Act & Assert
    expect(SearchCatalogRequestDto.safeParse({ language: 'es', order: 'best' }).success).toBe(true);
    expect(SearchCatalogRequestDto.safeParse({ order: 'best' }).success).toBe(false);
    expect(SearchCatalogRequestDto.safeParse({ language: 'es' }).success).toBe(false);
  });

  it('should reject no category at all, one it does not know and a content it does not know', () => {
    // Arrange
    const search = { language: 'es', order: 'best' };

    // Act & Assert
    for (const wrong of [
      { categories: [] },
      { categories: ['gossip'] },
      { content: { age: 'spicy', compromising: 'any' } },
    ]) {
      expect(SearchCatalogRequestDto.safeParse({ ...search, ...wrong }).success).toBe(false);
    }
  });
});

describe('ExploreCatalogResponseDto', () => {
  it('should carry what a row of the catalog shows, and never the options', () => {
    // Arrange
    const row = {
      dilemmaId: 'dilemma-1',
      originalId: 'dilemma-1',
      publicId: 'el-banista',
      text: 'Text of the first dilemma',
      category: 'honesty',
      tags: ['family'],
      minimumAge: 18,
      compromising: false,
      hasGap: false,
      optionCount: 2,
      own: false,
      liked: 'catalog',
    };

    // Act & Assert
    expect(
      ExploreCatalogResponseDto.parse({
        dilemmas: [row],
        total: 1,
        categories: 1,
        next: 'dilemma-1',
      }),
    ).toEqual({ dilemmas: [row], total: 1, categories: 1, next: 'dilemma-1' });
    expect(
      ExploreCatalogResponseDto.safeParse({
        dilemmas: [{ ...row, options: [] }],
        total: 1,
        categories: 1,
      }).success,
    ).toBe(false);
  });
});

describe('CatalogDilemmaResponseDto', () => {
  const detail = {
    dilemmaId: 'dilemma-1',
    publicId: 'el-banista',
    language: 'es',
    text: 'Text of the first dilemma',
    options: [
      { optionId: 'a', text: 'Yes' },
      { optionId: 'b', text: 'No' },
    ],
    category: 'honesty',
    tags: [],
    minimumAge: 16,
    compromising: false,
    hasGap: true,
    status: 'in-catalog',
    own: false,
    byTheCurationTeam: true,
    liked: null,
    statistics: { games: 4, answers: 35, likes: 3, topReactions: [{ reaction: '😂', count: 2 }] },
  };

  it('should carry how a dilemma is doing', () => {
    // Act & Assert
    expect(CatalogDilemmaResponseDto.parse(detail)).toEqual(detail);
  });

  it('should never carry how people voted it', () => {
    // Act & Assert
    expect(
      CatalogDilemmaResponseDto.safeParse({
        ...detail,
        statistics: { ...detail.statistics, voteSplit: null },
      }).success,
    ).toBe(false);
  });
});

describe('LikeFromCatalogRequestDto', () => {
  it('should read whether the player likes it', () => {
    // Act & Assert
    expect(LikeFromCatalogRequestDto.parse({ liked: false })).toEqual({ liked: false });
  });
});

describe('ReportFromCatalogRequestDto', () => {
  it('should read the reason, the comment and the language the player read it in', () => {
    // Arrange
    const report = { reason: 'confusing', comment: 'TestComment', language: 'es' };

    // Act & Assert
    expect(ReportFromCatalogRequestDto.parse(report)).toEqual(report);
  });

  it('should reject a reason it does not know', () => {
    // Act & Assert
    expect(
      ReportFromCatalogRequestDto.safeParse({ reason: 'boring', language: 'es' }).success,
    ).toBe(false);
  });
});
