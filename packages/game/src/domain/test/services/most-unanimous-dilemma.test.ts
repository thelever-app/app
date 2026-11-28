import { describe, expect, it } from 'vitest';
import { mostUnanimousDilemma } from '../../services/most-unanimous-dilemma.ts';

function voted(dilemmaId: string, ...counts: number[]) {
  return {
    dilemmaId,
    distribution: counts.map((count, index) => ({ optionId: `TestOption${index}`, count })),
  };
}

describe('mostUnanimousDilemma', () => {
  it('should pick the dilemma with the largest share in one option', () => {
    // Act
    const dilemmaId = mostUnanimousDilemma([
      voted('TestFirst', 2, 1),
      voted('TestSecond', 2, 2),
      voted('TestThird', 3, 0),
    ]);

    // Assert
    expect(dilemmaId).toBe('TestThird');
  });

  it('should compare the shares, not the counts', () => {
    // Act
    const dilemmaId = mostUnanimousDilemma([voted('TestMany', 6, 4), voted('TestFew', 3, 0)]);

    // Assert
    expect(dilemmaId).toBe('TestFew');
  });

  it('should pick the first one on a tie', () => {
    // Act
    const dilemmaId = mostUnanimousDilemma([voted('TestSecond', 0, 3), voted('TestFifth', 3, 0)]);

    // Assert
    expect(dilemmaId).toBe('TestSecond');
  });

  it('should leave out the dilemmas with fewer than 3 votes, and give none without any left', () => {
    // Act
    const some = mostUnanimousDilemma([voted('TestFew', 2, 0), voted('TestMany', 2, 1)]);
    const none = mostUnanimousDilemma([
      voted('TestFew', 2, 0),
      { dilemmaId: 'TestHidden', distribution: null },
    ]);

    // Assert
    expect(some).toBe('TestMany');
    expect(none).toBeNull();
  });
});
