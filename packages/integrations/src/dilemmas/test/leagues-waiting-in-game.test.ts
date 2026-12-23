import type { YourLeague } from '@thelever-app/game/published';
import { describe, expect, it } from 'vitest';
import { LeaguesWaitingInGame } from '../leagues-waiting-in-game.ts';

function league(name: string, answered: boolean, lastAnsweredOn: string | null): YourLeague {
  return {
    leagueId: name,
    name,
    dailyDilemmas: ['classic'],
    today: [{ ambience: 'classic', answered, missing: 1, toPredict: [] }],
    endsAt: null,
    revealReady: false,
    week: { position: 1, points: 0, closed: false },
    lastAnsweredOn,
    resting: false,
  };
}

function waitingAmong(...leagues: YourLeague[]): LeaguesWaitingInGame {
  return new LeaguesWaitingInGame({ execute: async () => leagues });
}

describe('LeaguesWaitingInGame', () => {
  it('should name the league waiting for the player that it last answered in', async () => {
    const waiting = waitingAmong(
      league('TestNever', false, null),
      league('TestLongAgo', false, '2026-12-01'),
      league('TestYesterday', false, '2026-12-13'),
      league('TestAnswered', true, '2026-12-14'),
    );

    expect(await waiting.waitingFor('TestIdentity')).toBe('TestYesterday');
  });

  it('should not name a league where the player rests', async () => {
    const waiting = waitingAmong(
      { ...league('TestResting', false, '2026-12-14'), resting: true },
      league('TestLongAgo', false, '2026-12-01'),
    );

    expect(await waiting.waitingFor('TestIdentity')).toBe('TestLongAgo');
  });

  it('should name none where no league waits', async () => {
    expect(
      await waitingAmong(league('TestAnswered', true, '2026-12-14')).waitingFor('TestIdentity'),
    ).toBeUndefined();
    expect(await waitingAmong().waitingFor('TestIdentity')).toBeUndefined();
  });
});
