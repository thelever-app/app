import { describe, expect, it } from 'vitest';
import type { LeagueDayTally } from '../../entities/league-day.ts';
import { weeklyTitles } from '../../services/weekly-titles.ts';

type Vote = LeagueDayTally['votes'][number];
type Hit = LeagueDayTally['hits'][number];

/** A closed day where each member voted with the minority (m), the majority (M) or neither (-). */
function day(votes: Record<string, 'm' | 'M' | '-'>, hits: readonly Hit[] = []): LeagueDayTally {
  return {
    votes: Object.entries(votes).map(([memberId, side]): Vote => ({
      memberId,
      minority: side === 'm',
      majority: side === 'M',
    })),
    hits,
  };
}

function hit(memberId: string, aboutId: string, right: boolean, points = right ? 40 : 0): Hit {
  return { memberId, aboutId, right, points };
}

const MEMBERS = ['ana', 'luis', 'marta'];

describe('the titles of the week of a league', () => {
  it('gives Verso suelto and La voz del grupo by how often each one voted with the minority or the majority', () => {
    const titles = weeklyTitles({
      memberIds: MEMBERS,
      tallies: [
        day({ ana: 'M', luis: 'M', marta: 'm' }),
        day({ ana: 'M', luis: 'M', marta: 'm' }),
        day({ ana: 'M', luis: 'm', marta: 'm' }),
        day({ ana: 'M', luis: 'M', marta: 'M' }),
      ],
    });

    expect(titles.find(({ title }) => title === 'verso-suelto')).toEqual({
      title: 'verso-suelto',
      winners: [{ playerIds: ['marta'], count: 3, of: 4 }],
      runnersUp: [{ playerIds: ['luis'], count: 1, of: 4 }],
    });
    expect(titles.find(({ title }) => title === 'la-voz-del-grupo')).toEqual({
      title: 'la-voz-del-grupo',
      winners: [{ playerIds: ['ana'], count: 4, of: 4 }],
      runnersUp: [{ playerIds: ['luis'], count: 3, of: 4 }],
    });
  });

  it('gives Libro abierto and Enigma by the share of predictions about each one that were right', () => {
    const tallies = [1, 2, 3].map(() =>
      day({ ana: '-', luis: '-', marta: '-' }, [
        hit('luis', 'ana', true),
        hit('marta', 'ana', true),
        hit('ana', 'luis', true),
        hit('marta', 'luis', false),
        hit('ana', 'marta', false),
        hit('luis', 'marta', false),
      ]),
    );

    const titles = weeklyTitles({ memberIds: MEMBERS, tallies });

    expect(titles.find(({ title }) => title === 'libro-abierto')?.winners).toEqual([
      { playerIds: ['ana'], count: 6, of: 6 },
    ]);
    expect(titles.find(({ title }) => title === 'enigma')?.winners).toEqual([
      { playerIds: ['marta'], count: 0, of: 6 },
    ]);
  });

  it('gives Almas gemelas to the pair with the most points predicting each other', () => {
    const tallies = [1, 2, 3].map(() =>
      day({ ana: '-', luis: '-', marta: '-' }, [
        hit('ana', 'luis', true, 70),
        hit('luis', 'ana', true, 40),
        hit('ana', 'marta', true, 40),
        hit('marta', 'ana', false),
        hit('luis', 'marta', false),
        hit('marta', 'luis', false),
      ]),
    );

    const titles = weeklyTitles({ memberIds: MEMBERS, tallies });

    expect(titles.find(({ title }) => title === 'almas-gemelas')).toEqual({
      title: 'almas-gemelas',
      winners: [{ playerIds: ['ana', 'luis'], count: 6, of: 6 }],
      runnersUp: [{ playerIds: ['ana', 'marta'], count: 3, of: 6 }],
    });
  });

  it('leaves out whoever answered fewer than 3 dilemmas of the week, and the titles nobody wins', () => {
    const titles = weeklyTitles({
      memberIds: MEMBERS,
      tallies: [
        day({ ana: 'M', luis: 'M', marta: 'm' }),
        day({ ana: 'M', luis: 'M', marta: 'm' }),
        day({ ana: 'M', luis: 'M' }),
        day({ ana: 'M', luis: 'M' }),
      ],
    });

    expect(titles).toEqual([]);
  });

  it('shows them in the order of the titles of a game, without Imán de reacciones nor El Mentalista', () => {
    const tallies = [1, 2, 3].map((n) =>
      day({ ana: 'M', luis: n === 1 ? 'm' : 'M', marta: 'm' }, [
        hit('ana', 'luis', true, 70),
        hit('luis', 'ana', true),
        hit('marta', 'ana', true),
        hit('ana', 'marta', false),
        hit('luis', 'marta', false),
        hit('marta', 'luis', false),
      ]),
    );

    const titles = weeklyTitles({ memberIds: MEMBERS, tallies });

    expect(titles.map(({ title }) => title)).toEqual([
      'almas-gemelas',
      'verso-suelto',
      'la-voz-del-grupo',
      'enigma',
      'libro-abierto',
    ]);
  });

  it('counts only the members still in the league', () => {
    const titles = weeklyTitles({
      memberIds: ['ana', 'luis'],
      tallies: [1, 2, 3].map(() => day({ ana: 'M', luis: 'M', marta: 'm' })),
    });

    expect(titles.find(({ title }) => title === 'verso-suelto')).toBeUndefined();
  });
});
