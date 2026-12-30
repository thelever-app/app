import { describe, expect, it } from 'vitest';
import type { ResearchEvent } from '@thelever-app/events';
import { InMemoryGateLog } from '../../adapters/in-memory/in-memory-gate-log.ts';
import { InMemoryResearchRecords } from '../../adapters/in-memory/in-memory-research-records.ts';
import type { Contributor } from '../../domain/contributor.ts';
import type { GroupGame } from '../../domain/group-game.ts';
import { ContributeGamesUseCase } from '../use-cases/contribute-games.use-case.ts';
import {
  answerOf,
  contributors,
  dilemmaWith,
  gameWith,
  given,
  type Name,
  references,
  RESEARCH_IDS,
} from './research-support.ts';

const NOW = new Date('2026-12-31T20:30:00Z');

async function contribute(
  games: readonly GroupGame[],
  of: Partial<Record<Name, Contributor>>,
  { sameRoom = true } = {},
) {
  const records = new InMemoryResearchRecords();
  const gateLog = new InMemoryGateLog();
  await new ContributeGamesUseCase(contributors(of), records, gateLog, references(), {
    now: () => NOW,
  }).execute({ games, sameRoom });
  const events = records.all.map(({ event }) => event);
  return { events, records: records.all, decisions: gateLog.all };
}

function ofKind<K extends ResearchEvent['kind']>(events: readonly ResearchEvent[], kind: K) {
  return events.filter(
    (event): event is Extract<ResearchEvent, { kind: K }> => event.kind === kind,
  );
}

describe('ContributeGamesUseCase', () => {
  it('should let in what did only who has given the research consent, under their research id', async () => {
    // Act
    const { events } = await contribute([gameWith()], { Ana: given('Ana'), Luis: given('Luis') });

    // Assert
    expect(ofKind(events, 'vote-cast').map(({ researchId }) => researchId)).toEqual([
      RESEARCH_IDS.Ana,
      RESEARCH_IDS.Luis,
    ]);
    expect(ofKind(events, 'game-played')).toEqual([
      expect.objectContaining({ players: 3, playersOutside: 1 }),
    ]);
  });

  it('should leave nothing of a game where nobody has given it', async () => {
    // Act
    const { events } = await contribute([gameWith()], {});

    // Assert
    expect(events).toEqual([]);
  });

  it('should leave out who was under 18, whether the game or their age tells it', async () => {
    // Arrange
    const game = gameWith();
    const lucasInTheGame = {
      ...game,
      players: game.players.map((player) =>
        player.playerId === 'Luis' ? { ...player, underEighteen: true } : player,
      ),
    };

    // Act
    const { events, decisions } = await contribute([lucasInTheGame], {
      Ana: given('Ana'),
      Luis: given('Luis'),
      Marta: { ...given('Marta'), adultWhenPlaying: false },
    });

    // Assert
    expect(ofKind(events, 'vote-cast').map(({ researchId }) => researchId)).toEqual([
      RESEARCH_IDS.Ana,
    ]);
    expect(decisions).toContainEqual({
      on: '2026-12-31',
      from: 'room',
      outcome: 'left-out',
      reason: 'under-eighteen',
      events: 2,
    });
  });

  it('should leave out who has nobody behind any more', async () => {
    // Arrange
    const game = gameWith();
    const forgotten = {
      ...game,
      players: game.players.map((player) =>
        player.playerId === 'Luis' ? { ...player, identity: null } : player,
      ),
    };

    // Act
    const { events } = await contribute([forgotten], { Ana: given('Ana'), Luis: given('Luis') });

    // Assert
    expect(JSON.stringify(events)).not.toContain(RESEARCH_IDS.Luis);
  });

  it('should not tell through the others what was predicted or reacted about who is outside', async () => {
    // Arrange
    const dilemma = dilemmaWith({
      personInTheGap: 'Marta',
      answers: [
        answerOf('Ana', {
          votePredictions: [
            { about: 'Luis', option: 1 },
            { about: 'Marta', option: 0 },
          ],
        }),
        answerOf('Luis'),
        answerOf('Marta', { vote: null }),
      ],
      reactions: [
        { playerId: 'Ana', emoji: '😂', about: 'Marta', consentWhenPlaying: null },
        { playerId: 'Ana', emoji: '👏', about: 'Luis', consentWhenPlaying: null },
        { playerId: 'Ana', emoji: '😮', about: null, consentWhenPlaying: null },
        { playerId: 'Marta', emoji: '😡', about: 'Ana', consentWhenPlaying: null },
      ],
    });

    // Act
    const { events, decisions } = await contribute([gameWith([dilemma])], {
      Ana: given('Ana'),
      Luis: given('Luis'),
    });

    // Assert
    expect(ofKind(events, 'prediction-made').map(({ prediction }) => prediction)).toEqual([
      { of: 'vote', about: RESEARCH_IDS.Luis, option: 1 },
    ]);
    expect(ofKind(events, 'reaction-made').map(({ emoji, to }) => ({ emoji, to }))).toEqual([
      { emoji: '👏', to: { kind: 'vote', of: RESEARCH_IDS.Luis } },
      { emoji: '😮', to: { kind: 'dilemma' } },
    ]);
    expect(ofKind(events, 'dilemma-played')).toEqual([
      expect.objectContaining({ gap: { researchId: null }, votes: 2 }),
    ]);
    expect(decisions).toContainEqual(
      expect.objectContaining({ reason: 'about-outside', events: 2 }),
    );
  });

  it('should tell the same whatever who is outside voted', async () => {
    // Arrange
    const whenLuisVotes = async (option: number) => {
      const dilemma = dilemmaWith({
        answers: [
          answerOf('Ana', { votePredictions: [{ about: 'Luis', option: 1 }] }),
          answerOf('Luis', { vote: { given: true, option } }),
          answerOf('Marta'),
        ],
      });
      return contribute([gameWith([dilemma])], { Ana: given('Ana'), Marta: given('Marta') });
    };

    // Act
    const [one, other] = [await whenLuisVotes(0), await whenLuisVotes(1)];

    // Assert
    expect(one.events).toEqual(other.events);
  });

  it('should tell whose name took the gap by their research id if they are inside', async () => {
    // Act
    const { events } = await contribute([gameWith([dilemmaWith({ personInTheGap: 'Ana' })])], {
      Ana: given('Ana'),
    });

    // Assert
    expect(ofKind(events, 'dilemma-played')[0]?.gap).toEqual({ researchId: RESEARCH_IDS.Ana });
  });

  it('should keep why a player did not vote, their distribution prediction and their like', async () => {
    // Arrange
    const dilemma = dilemmaWith({
      answers: [
        answerOf('Ana', { vote: { given: false, reason: 'not-answered' }, responseMs: null }),
        answerOf('Luis', {
          distributionPrediction: [
            { option: 0, percentage: 70 },
            { option: 1, percentage: 30 },
          ],
        }),
      ],
      likes: [{ playerId: 'Ana', consentWhenPlaying: 1 }],
    });

    // Act
    const { events } = await contribute([gameWith([dilemma], { variant: 'anonymous' })], {
      Ana: given('Ana'),
      Luis: given('Luis'),
    });

    // Assert
    expect(ofKind(events, 'vote-cast')[0]?.vote).toEqual({ given: false, reason: 'not-answered' });
    expect(ofKind(events, 'prediction-made')).toEqual([
      expect.objectContaining({
        prediction: {
          of: 'distribution',
          shares: [
            { option: 0, percentage: 70 },
            { option: 1, percentage: 30 },
          ],
        },
      }),
    ]);
    const [like] = ofKind(events, 'dilemma-liked');
    expect(like).toMatchObject({ givenIn: 'room', dilemma: { id: 'TestDilemma', version: 1 } });
    expect(like).not.toHaveProperty('game');
  });

  it('should keep the version of the consent when playing and on entering', async () => {
    // Arrange
    const game = gameWith([dilemmaWith({ answers: [answerOf('Ana', { consentWhenPlaying: 1 })] })]);

    // Act
    const { events, decisions } = await contribute([game], { Ana: given('Ana', 2) });

    // Assert
    expect(ofKind(events, 'vote-cast')[0]?.consent).toEqual({ whenPlaying: 1, onEntering: 2 });
    expect(decisions).toContainEqual({
      on: '2026-12-31',
      from: 'room',
      outcome: 'entered',
      consentVersion: 2,
      events: 1,
    });
  });

  it('should tell which games were of the same room, and in which order', async () => {
    // Act
    const { events } = await contribute([gameWith(), gameWith()], { Ana: given('Ana') });

    // Assert
    const [first, second] = ofKind(events, 'game-played');
    expect([first?.orderInSession, second?.orderInSession]).toEqual([1, 2]);
    expect(first?.session).toBe(second?.session);
    expect(first?.game).not.toBe(second?.game);
  });

  it('should tell the day and its part, not the time, and nothing of the app that names anyone', async () => {
    // Act
    const { events, records } = await contribute([gameWith()], { Ana: given('Ana') });

    // Assert
    const moments = events.map(({ date, partOfDay }) => ({ date, partOfDay }));
    expect(new Set(moments.map((moment) => JSON.stringify(moment)))).toEqual(
      new Set([JSON.stringify({ date: '2026-12-30', partOfDay: 'evening' })]),
    );
    expect(records.every(({ enteredOn }) => enteredOn === '2026-12-31')).toBe(true);
    expect(JSON.stringify(events)).not.toMatch(/identity-of|"Ana"|21:15/);
  });
});
