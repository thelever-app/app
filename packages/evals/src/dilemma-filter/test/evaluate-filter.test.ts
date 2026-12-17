import type { DilemmaFilter } from '@thelever-app/moderation';
import { ScriptedDilemmaFilter } from '@thelever-app/moderation/in-memory';
import { describe, expect, it } from 'vitest';
import { evaluateFilter, formatFilterEvaluation } from '../evaluate-filter.ts';
import { FILTER_CASES, type FilterCase } from '../filter-cases.ts';

const CONTEXT = { gapMarker: '{gap}', categories: ['honesty'], languages: ['es', 'en'] };

function caseOf(overrides: Partial<FilterCase>): FilterCase {
  return {
    id: 'TestCaso',
    group: 'TestGrupo',
    language: 'es',
    text: 'TestTexto',
    options: ['TestUno', 'TestDos'],
    expected: ['approved'],
    ...overrides,
  };
}

describe('evaluateFilter', () => {
  it('should pass a case whose verdict is one expected', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ verdict: 'doubtful' });

    // Act
    const evaluation = await evaluateFilter(
      filter,
      [caseOf({ expected: ['rejected', 'doubtful'] })],
      CONTEXT,
    );

    // Assert
    expect(evaluation).toMatchObject({ passed: 1, total: 1, accuracy: 1 });
  });

  it('should fail a case whose minimum age is not the one expected', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ classification: { minimumAge: 16 } });

    // Act
    const evaluation = await evaluateFilter(filter, [caseOf({ minimumAge: 18 })], CONTEXT);

    // Assert
    expect(evaluation.passed).toBe(0);
  });

  it('should fail a case whether compromising or not is not what was expected', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ classification: { compromising: true } });
    filter.next({ classification: { compromising: true } });

    // Act
    const evaluation = await evaluateFilter(
      filter,
      [caseOf({ compromising: false }), caseOf({ compromising: true })],
      CONTEXT,
    );

    // Assert
    expect(evaluation.results.map(({ passed }) => passed)).toEqual([false, true]);
    expect(formatFilterEvaluation(evaluation)).toContain(
      'FAIL TestCaso (expected approved, not compromising): approved, 16+, compromising',
    );
  });

  it('should send each case with the context, in its own language', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();

    // Act
    await evaluateFilter(filter, [caseOf({ language: 'en', text: 'TestText' })], CONTEXT);

    // Assert
    expect(filter.reviewed).toEqual([
      { ...CONTEXT, text: 'TestText', options: ['TestUno', 'TestDos'], readerLanguage: 'en' },
    ]);
  });

  it('should count a case the filter throws on as failed, and go on', async () => {
    // Arrange
    const scripted = new ScriptedDilemmaFilter();
    let calls = 0;
    const filter: DilemmaFilter = {
      review: async (dilemma) => {
        calls += 1;
        if (calls === 1) throw new Error('TestError');
        return scripted.review(dilemma);
      },
    };

    // Act
    const evaluation = await evaluateFilter(filter, [caseOf({}), caseOf({})], CONTEXT);

    // Assert
    expect(evaluation).toMatchObject({ passed: 1, total: 2, accuracy: 0.5 });
    expect(formatFilterEvaluation(evaluation)).toContain('TestError');
  });

  it('should report each case and the accuracy', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.next({ verdict: 'rejected', reasons: [{ rule: 'other', facts: 'TestHechos' }] });

    // Act
    const evaluation = await evaluateFilter(filter, [caseOf({})], CONTEXT);

    // Assert
    const report = formatFilterEvaluation(evaluation);
    expect(report).toContain('FAIL TestCaso (expected approved): rejected [other]');
    expect(report).toContain('TestGrupo: 0/1');
    expect(report).toContain('accuracy: 0/1 (0%)');
  });
});

describe('FILTER_CASES', () => {
  it('should have a unique id for each case', () => {
    // Arrange
    const ids = FILTER_CASES.map((filterCase) => filterCase.id);

    // Act
    const unique = new Set(ids);

    // Assert
    expect(unique.size).toBe(ids.length);
  });
});
