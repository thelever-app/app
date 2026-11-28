import { describe, expect, it } from 'vitest';
import {
  anonymousGameResults,
  type AnonymousResultsDilemma,
} from '../../services/anonymous-game-results.ts';

const EVERYONE = ['TestAna', 'TestLuis', 'TestMarta'];

/**
 * A dilemma everyone votes, unless left out: the points each one scored for their distribution
 * prediction and the milliseconds each one took to answer.
 */
function dilemma(
  dilemmaId: string,
  {
    points = {},
    times = {},
    notVoted = [],
    personInTheGap = null,
  }: {
    points?: Record<string, number>;
    times?: Record<string, number>;
    notVoted?: readonly string[];
    personInTheGap?: string | null;
  } = {},
): AnonymousResultsDilemma {
  const voterIds = EVERYONE.filter(
    (playerId) => !notVoted.includes(playerId) && playerId !== personInTheGap,
  );
  return {
    dilemmaId,
    personInTheGap,
    voterIds: new Set(voterIds),
    points: new Map(Object.entries(points)),
    responseTimesMs: new Map(
      [...voterIds, ...(personInTheGap ? [personInTheGap] : [])].map((playerId) => [
        playerId,
        times[playerId] ?? 20_000,
      ]),
    ),
  };
}

function players(points: Record<string, number> = {}) {
  return EVERYONE.map((playerId) => ({ playerId, points: points[playerId] ?? 0 }));
}

function titleOf(results: ReturnType<typeof anonymousGameResults>, title: string) {
  return results.titles.find((candidate) => candidate.title === title);
}

describe('anonymousGameResults', () => {
  it('should give Ojo de halcón, El Rayo and El Mentalista in this order', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { points: { TestLuis: 98, TestAna: 60 }, times: { TestMarta: 5000 } }),
      dilemma('TestSecond'),
      dilemma('TestThird'),
    ];

    // Act
    const results = anonymousGameResults({ players: players({ TestLuis: 98 }), dilemmas });

    // Assert
    expect(results.titles.map(({ title }) => title)).toEqual([
      'ojo-de-halcon',
      'el-rayo',
      'el-mentalista',
    ]);
  });

  it('should give Ojo de halcón to the best distribution prediction of a single dilemma, with its dilemma', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { points: { TestAna: 80, TestLuis: 70, TestMarta: 60 } }),
      dilemma('TestSecond', { points: { TestAna: 81, TestLuis: 98, TestMarta: 60 } }),
      dilemma('TestThird', { points: { TestAna: 95, TestLuis: 98, TestMarta: 60 } }),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert: the first dilemma of his best one.
    expect(titleOf(results, 'ojo-de-halcon')).toEqual({
      title: 'ojo-de-halcon',
      winners: [{ playerIds: ['TestLuis'], count: 98, of: null, dilemmaId: 'TestSecond' }],
      runnersUp: [{ playerIds: ['TestAna'], count: 95, of: null, dilemmaId: 'TestThird' }],
    });
  });

  it('should give El Rayo to who took the least time on average to answer, in milliseconds', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { times: { TestAna: 10_000, TestLuis: 30_000, TestMarta: 12_000 } }),
      dilemma('TestSecond', { times: { TestAna: 20_000, TestLuis: 30_000, TestMarta: 15_000 } }),
      dilemma('TestThird', { times: { TestAna: 13_000, TestLuis: 30_000, TestMarta: 15_000 } }),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert
    expect(titleOf(results, 'el-rayo')).toEqual({
      title: 'el-rayo',
      winners: [{ playerIds: ['TestMarta'], count: 14_000, of: null }],
      runnersUp: [{ playerIds: ['TestAna'], count: 14_333, of: null }],
    });
  });

  it('should count the time of the person in the gap, who answers too', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { personInTheGap: 'TestLuis', times: { TestLuis: 1000 } }),
      dilemma('TestSecond', { times: { TestLuis: 1000 } }),
      dilemma('TestThird', { times: { TestLuis: 1000 } }),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert
    expect(titleOf(results, 'el-rayo')?.winners).toEqual([
      { playerIds: ['TestLuis'], count: 1000, of: null },
    ]);
  });

  it('should leave out of the titles who voted fewer than 3 dilemmas, the person in the gap counting', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { personInTheGap: 'TestAna', points: { TestMarta: 99, TestAna: 50 } }),
      dilemma('TestSecond', { notVoted: ['TestMarta'], times: { TestMarta: 1000 } }),
      dilemma('TestThird', { points: { TestLuis: 70 } }),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert
    expect(titleOf(results, 'ojo-de-halcon')?.winners).toEqual([
      { playerIds: ['TestLuis'], count: 70, of: null, dilemmaId: 'TestThird' },
    ]);
    expect(titleOf(results, 'el-rayo')).toBeUndefined();
  });

  it('should skip a title where everybody ties', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { points: { TestAna: 90, TestLuis: 90, TestMarta: 90 } }),
      dilemma('TestSecond'),
      dilemma('TestThird'),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert
    expect(titleOf(results, 'ojo-de-halcon')).toBeUndefined();
    expect(titleOf(results, 'el-rayo')).toBeUndefined();
  });

  it('should share a title on a tie', () => {
    // Arrange
    const dilemmas = [
      dilemma('TestFirst', { points: { TestAna: 90, TestLuis: 90, TestMarta: 50 } }),
      dilemma('TestSecond'),
      dilemma('TestThird'),
    ];

    // Act
    const results = anonymousGameResults({ players: players(), dilemmas });

    // Assert
    expect(titleOf(results, 'ojo-de-halcon')?.winners.map(({ playerIds }) => playerIds)).toEqual([
      ['TestAna'],
      ['TestLuis'],
    ]);
  });

  it('should make El Mentalista whoever leads the ranking with some points, as it marks them', () => {
    // Act
    const results = anonymousGameResults({
      players: players({ TestAna: 150, TestLuis: 150, TestMarta: 90 }),
      dilemmas: [dilemma('TestFirst'), dilemma('TestSecond'), dilemma('TestThird')],
    });

    // Assert
    expect(titleOf(results, 'el-mentalista')).toEqual({
      title: 'el-mentalista',
      winners: [
        { playerIds: ['TestAna'], count: 150, of: null },
        { playerIds: ['TestLuis'], count: 150, of: null },
      ],
      runnersUp: [],
    });
    expect(
      results.ranking.filter(({ mentalist }) => mentalist).map(({ playerId }) => playerId),
    ).toEqual(['TestAna', 'TestLuis']);
  });

  it('should have nobody as El Mentalista without points, and nobody who knows anyone best', () => {
    // Act
    const results = anonymousGameResults({
      players: players(),
      dilemmas: [dilemma('TestFirst'), dilemma('TestSecond'), dilemma('TestThird')],
    });

    // Assert
    expect(titleOf(results, 'el-mentalista')).toBeUndefined();
    expect(results.knownBestBy.size).toBe(0);
  });
});
