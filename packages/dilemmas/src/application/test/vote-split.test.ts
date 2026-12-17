import { describe, expect, it } from 'vitest';
import { voteSplitOf } from '../vote-split.ts';

function answers(...groups: readonly [position: number, count: number][]): number[] {
  return groups.flatMap(([position, count]) => Array.from({ length: count }, () => position));
}

describe('voteSplitOf', () => {
  it('should give no split below 20 answers', () => {
    expect(voteSplitOf(answers([0, 10], [1, 9]), 2)).toBeNull();
  });

  it('should keep the split of 20 answers until there are 40', () => {
    // Arrange
    const first20 = answers([0, 10], [1, 10]);

    // Act & Assert
    expect(voteSplitOf([...first20, ...answers([0, 10])], 2)).toEqual({
      answers: 20,
      percentages: [50, 50],
    });
    expect(voteSplitOf([...first20, ...answers([0, 20])], 2)).toEqual({
      answers: 40,
      percentages: [75, 25],
    });
  });

  it('should give no split when at most 2 answers are off the majority', () => {
    expect(voteSplitOf(answers([0, 23], [1, 2]), 2)).toBeNull();
  });

  it('should give whole percentages that add up to 100', () => {
    // Act
    const split = voteSplitOf(answers([0, 7], [1, 7], [2, 6]), 3);

    // Assert
    expect(split?.percentages).toEqual([35, 35, 30]);
    expect(split?.percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
  });
});
