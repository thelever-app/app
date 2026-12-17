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

  it('should give the spelling the filter corrected', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ spelling: { from: 'Test', to: 'Fixed' } });

    // Act
    const { corrected } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(corrected).toEqual({
      text: 'FixedQuestion of {gap}?',
      options: ['FixedYes', 'FixedNo'],
    });
  });

  it('should give no correction when the filter corrected nothing', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ spelling: { from: 'Absent', to: 'Fixed' } });

    // Act
    const { corrected } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(corrected).toBeNull();
  });

  it('should give no correction with another number of options', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    const corrected = { text: 'TestQuestion of {gap}?', options: ['TestYes.'] };
    const review = filter.review.bind(filter);
    filter.review = async (dilemma) => ({ ...(await review(dilemma)), corrected });

    // Act
    const output = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(output.corrected).toBeNull();
  });

  it.each([
    ['removes the gap', { from: ' of {gap}', to: ' of it' }],
    ['adds a gap', { from: 'TestYes', to: 'TestYes {gap}' }],
    ['empties a part', { from: 'TestNo', to: ' ' }],
  ])('should give no correction when it %s', async (_case, spelling) => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ spelling });

    // Act
    const { corrected } = await new ReviewDilemmaUseCase(filter).execute(DILEMMA);

    // Assert
    expect(corrected).toBeNull();
  });
});
