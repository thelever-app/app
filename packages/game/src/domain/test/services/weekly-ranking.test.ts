import { describe, expect, it } from 'vitest';
import { weeklyRanking } from '../../services/weekly-ranking.ts';

describe('the weekly ranking of a league', () => {
  it('adds up the points of each day of the week for each member in the league', () => {
    const ranking = weeklyRanking({
      memberIds: ['ana', 'luis', 'marta'],
      days: [
        {
          day: '2026-12-07',
          points: new Map([
            ['luis', 60],
            ['ana', 40],
          ]),
        },
        {
          day: '2026-12-08',
          points: new Map([
            ['luis', 40],
            ['marta', 70],
          ]),
        },
      ],
    });

    expect(ranking).toEqual([
      { playerId: 'luis', points: 100, position: 1, mentalist: true },
      { playerId: 'marta', points: 70, position: 2, mentalist: false },
      { playerId: 'ana', points: 40, position: 3, mentalist: false },
    ]);
  });

  it('counts 0 for a member with no points, and leaves out whoever is not in the league', () => {
    const ranking = weeklyRanking({
      memberIds: ['ana', 'pablo'],
      days: [
        {
          day: '2026-12-07',
          points: new Map([
            ['ana', 40],
            ['luis', 90],
          ]),
        },
      ],
    });

    expect(ranking.map(({ playerId, points }) => [playerId, points])).toEqual([
      ['ana', 40],
      ['pablo', 0],
    ]);
  });

  it('shares the lead, and nobody leads with no points', () => {
    expect(
      weeklyRanking({
        memberIds: ['ana', 'luis'],
        days: [
          {
            day: '2026-12-07',
            points: new Map([
              ['ana', 40],
              ['luis', 40],
            ]),
          },
        ],
      }).map(({ mentalist }) => mentalist),
    ).toEqual([true, true]);
    expect(
      weeklyRanking({ memberIds: ['ana'], days: [] }).map(({ mentalist }) => mentalist),
    ).toEqual([false]);
  });
});
