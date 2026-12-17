import { describe, expect, it } from 'vitest';
import { ScriptedDilemmaFilter } from '../../../adapters/in-memory/scripted-dilemma-filter.ts';
import { ReviewDilemmaUseCase } from '../../use-cases/review-dilemma.use-case.ts';

const DILEMMA = {
  text: 'TestQuestion of {gap}?',
  options: ['TestYes', 'TestNo'],
  gapMarker: '{gap}',
  categories: ['honesty', 'loyalty'],
  languages: ['es', 'en'],
  readerLanguage: 'es',
};

describe('ReviewDilemmaUseCase', () => {
  it('should give at most 5 tags, trimmed, in lower case and once each', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ classification: { tags: [' A ', 'a', 'B', 'C', '', 'D', 'E', 'F'] } });

    // Act
    const { classification } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(classification.tags).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('should give each reason of a rejection the section of the terms of use', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({
      verdict: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'TestFacts' }],
    });

    // Act
    const { verdict, reasons } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(verdict).toBe('rejected');
    expect(reasons).toEqual([
      { rule: 'offensive-content', facts: 'TestFacts', termsSection: expect.any(String) },
    ]);
  });

  it('should give no reasons when it approves', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ reasons: [{ rule: 'other', facts: 'TestFacts' }] });

    // Act
    const { reasons } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(reasons).toEqual([]);
  });

  it('should read only the text of the dilemma', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();

    // Act
    await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(filter.reviewed).toEqual([DILEMMA]);
  });
});
