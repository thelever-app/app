import type { PlayedGame, Seal } from '@thelever-app/game';
import type { GroupGame } from '@thelever-app/research/published';
import { describe, expect, it } from 'vitest';
import {
  PlayedLeagueDaysInResearch,
  PlayedRoomsInResearch,
  PlayedSentGamesInResearch,
} from '../played-games-in-research.ts';

const SEAL: Seal = {
  gameConsentVersion: '3',
  researchConsentVersion: '2',
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};

const PLAYED: PlayedGame = {
  variant: 'nominal',
  ambience: 'spicy',
  dilemmaLanguage: 'es',
  timePerDilemmaSeconds: 120,
  players: [
    { playerId: 'ana', identity: 'TestAnaIdentity', underEighteen: false },
    { playerId: 'luis', identity: null, underEighteen: false },
  ],
  dilemmas: [
    {
      dilemmaId: 'TestDilemma',
      version: 3,
      optionIds: ['push', 'stay'],
      position: 1,
      origin: 'specific',
      private: true,
      personInTheGap: 'luis',
      revealedBy: 'early',
      timeSpentMs: 8000,
      answers: [
        {
          playerId: 'ana',
          vote: 'stay',
          didNotVote: null,
          votePredictions: [{ playerId: 'luis', vote: 'push' }],
          distributionPrediction: [
            { optionId: 'push', share: 25 },
            { optionId: 'stay', share: 75 },
          ],
          optionOrder: ['stay', 'push'],
          responseTimeMs: 4000,
          language: 'ca',
          seal: SEAL,
        },
        {
          playerId: 'luis',
          vote: null,
          didNotVote: 'not-answered',
          votePredictions: [],
          distributionPrediction: null,
          optionOrder: null,
          responseTimeMs: null,
          language: null,
          seal: null,
        },
      ],
      reactions: [{ playerId: 'ana', aboutId: null, emoji: '😮', seal: SEAL }],
      likes: [{ playerId: 'ana', seal: { ...SEAL, researchConsentVersion: null } }],
    },
  ],
};

function research() {
  const taken: { readonly games: readonly GroupGame[]; readonly sameRoom: boolean }[] = [];
  return {
    taken,
    contributeGames: {
      execute: async (input: (typeof taken)[number]) => void taken.push(input),
    },
  };
}

describe('What was played, in Research', () => {
  it('should take the games of a room together, with the options by their position', async () => {
    const { contributeGames, taken } = research();

    await new PlayedRoomsInResearch(contributeGames).record([
      { ...PLAYED, startedAt: new Date('2026-12-30T21:15:00Z') },
      { ...PLAYED, startedAt: new Date('2026-12-31T00:05:00Z') },
    ]);

    expect(taken).toHaveLength(1);
    expect(taken[0]?.sameRoom).toBe(true);
    expect(taken[0]?.games.map(({ playedIn, playedOn }) => [playedIn, playedOn])).toEqual([
      ['room', { date: '2026-12-30', partOfDay: 'evening' }],
      ['room', { date: '2026-12-31', partOfDay: 'night' }],
    ]);
    expect(taken[0]?.games[0]).toMatchObject({
      variant: 'nominal',
      ambience: 'spicy',
      language: 'es',
      secondsPerDilemma: 120,
      players: PLAYED.players,
    });
    expect(taken[0]?.games[0]?.dilemmas).toEqual([
      {
        id: 'TestDilemma',
        version: 3,
        position: 1,
        origin: 'specific',
        private: true,
        personInTheGap: 'luis',
        revealedBy: 'early',
        revealMs: 8000,
        answers: [
          {
            playerId: 'ana',
            vote: { given: true, option: 1 },
            optionOrder: [1, 0],
            responseMs: 4000,
            language: 'ca',
            votePredictions: [{ about: 'luis', option: 0 }],
            distributionPrediction: [
              { option: 0, percentage: 25 },
              { option: 1, percentage: 75 },
            ],
            consentWhenPlaying: 2,
          },
          {
            playerId: 'luis',
            vote: { given: false, reason: 'not-answered' },
            optionOrder: null,
            responseMs: null,
            language: null,
            votePredictions: [],
            distributionPrediction: null,
            consentWhenPlaying: null,
          },
        ],
        reactions: [{ playerId: 'ana', about: null, emoji: '😮', consentWhenPlaying: 2 }],
        likes: [{ playerId: 'ana', consentWhenPlaying: null }],
      },
    ]);
  });

  it('should take a sent game alone, as of when it was sent', async () => {
    const { contributeGames, taken } = research();

    await new PlayedSentGamesInResearch(contributeGames).record({
      ...PLAYED,
      sentAt: new Date('2026-12-30T09:00:00Z'),
    });

    expect(taken).toMatchObject([
      {
        sameRoom: false,
        games: [{ playedIn: 'sent-game', playedOn: { date: '2026-12-30', partOfDay: 'morning' } }],
      },
    ]);
  });

  it('should take a day of a league with its own date, and without a part of the day', async () => {
    const { contributeGames, taken } = research();

    await new PlayedLeagueDaysInResearch(contributeGames).record({ ...PLAYED, day: '2026-12-30' });

    expect(taken).toMatchObject([
      {
        sameRoom: false,
        games: [{ playedIn: 'league', playedOn: { date: '2026-12-30', partOfDay: null } }],
      },
    ]);
  });
});
