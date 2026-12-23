import type { Usage, UsageFact } from '@thelever-app/game';
import { describe, expect, it } from 'vitest';
import { MeteredUsage } from '../../telemetry/metered-usage.ts';
import { recordMetrics } from '../support/recorded-metrics.ts';

const recorded = recordMetrics();

class KeptUsage implements Usage {
  readonly facts: UsageFact[] = [];
  async record(fact: UsageFact): Promise<void> {
    this.facts.push(fact);
  }
}

/** The count of each series of the metric, by its labels. */
async function countsOf(name: string) {
  return (await recorded.pointsOf(name)).map(({ attributes, value }) => ({ attributes, value }));
}

describe('MeteredUsage', () => {
  it('should count each fact of a sent game, never with an id, and pass every fact on', async () => {
    // Arrange
    const kept = new KeptUsage();
    const usage = new MeteredUsage(kept);
    const facts: UsageFact[] = [
      {
        kind: 'sent-game-sent',
        identity: 'TestAnaIdentity',
        sentGameId: 'TestSentGame',
        members: 4,
        deadlineHours: 72,
        fromAnother: false,
        fromDilemma: null,
        fromRoom: false,
      },
      { kind: 'sent-game-claimed', identity: 'TestLuisIdentity', sentGameId: 'TestSentGame' },
      { kind: 'sent-game-claimed', identity: 'TestMartaIdentity', sentGameId: 'TestSentGame' },
      { kind: 'sent-game-finished', identity: 'TestLuisIdentity', sentGameId: 'TestSentGame' },
      {
        kind: 'sent-game-shared',
        identity: 'TestLuisIdentity',
        sentGameId: 'TestSentGame',
        what: 'reminder',
      },
      {
        kind: 'sent-game-closed',
        identities: ['TestAnaIdentity', 'TestLuisIdentity'],
        sentGameId: 'TestSentGame',
        by: 'deadline',
        members: 4,
        msToClose: 1000,
      },
      { kind: 'room-created', identity: 'TestAnaIdentity', roomId: 'TestRoom' },
    ];

    // Act
    for (const fact of facts) await usage.record(fact);

    // Assert
    expect(kept.facts).toEqual(facts);
    const counts = await countsOf('thelever.sent_games');
    // Only the facts of sent games: rooms have the metrics of their messages.
    expect(counts).toHaveLength(5);
    expect(counts).toEqual(
      expect.arrayContaining([
        {
          attributes: { fact: 'sent', 'deadline.hours': '72', 'sent.from': 'other' },
          value: 1,
        },
        { attributes: { fact: 'claimed' }, value: 2 },
        { attributes: { fact: 'finished' }, value: 1 },
        { attributes: { fact: 'shared', what: 'reminder' }, value: 1 },
        { attributes: { fact: 'closed', 'closed.by': 'deadline' }, value: 1 },
      ]),
    );
  });

  it.each([
    ['room', { fromDilemma: null, fromRoom: true }],
    ['dilemma', { fromDilemma: 'daily', fromRoom: false }],
    ['other', { fromDilemma: null, fromRoom: false }],
  ] as const)('should tell that a sent game comes from: %s', async (from, comesFrom) => {
    // Arrange
    const usage = new MeteredUsage(new KeptUsage());

    // Act
    await usage.record({
      kind: 'sent-game-sent',
      identity: 'TestAnaIdentity',
      sentGameId: 'TestSentGame',
      members: 4,
      // Of its own each time: the counts of the file add up.
      deadlineHours: from.length,
      fromAnother: false,
      ...comesFrom,
    });

    // Assert
    expect(await countsOf('thelever.sent_games')).toContainEqual({
      attributes: { fact: 'sent', 'deadline.hours': String(from.length), 'sent.from': from },
      value: 1,
    });
  });

  it('should count each fact of a league, never with an id, and pass every fact on', async () => {
    // Arrange
    const kept = new KeptUsage();
    const usage = new MeteredUsage(kept);
    const facts: UsageFact[] = [
      {
        kind: 'league-founded',
        identity: 'TestAnaIdentity',
        leagueId: 'TestLeague',
        dailyDilemmas: ['classic', 'spicy'],
      },
      {
        kind: 'league-founded',
        identity: 'TestLuisIdentity',
        leagueId: 'TestOtherLeague',
        dailyDilemmas: ['classic'],
      },
      { kind: 'league-joined', identity: 'TestMartaIdentity', leagueId: 'TestLeague' },
      { kind: 'league-joined', identity: 'TestPedroIdentity', leagueId: 'TestLeague' },
      {
        kind: 'league-answered',
        identity: 'TestMartaIdentity',
        leagueId: 'TestLeague',
        playing: 3,
      },
      { kind: 'league-reminded', identity: 'TestMartaIdentity', leagueId: 'TestLeague' },
      { kind: 'league-left', identity: 'TestPedroIdentity', leagueId: 'TestLeague', by: 'member' },
      { kind: 'league-left', identity: 'TestMartaIdentity', leagueId: 'TestLeague', by: 'founder' },
    ];

    // Act
    for (const fact of facts) await usage.record(fact);

    // Assert
    expect(kept.facts).toEqual(facts);
    const counts = await countsOf('thelever.leagues');
    expect(counts).toHaveLength(7);
    expect(counts).toEqual(
      expect.arrayContaining([
        { attributes: { fact: 'founded', 'daily.dilemmas': 'classic+spicy' }, value: 1 },
        { attributes: { fact: 'founded', 'daily.dilemmas': 'classic' }, value: 1 },
        { attributes: { fact: 'joined' }, value: 2 },
        { attributes: { fact: 'answered' }, value: 1 },
        { attributes: { fact: 'reminded' }, value: 1 },
        { attributes: { fact: 'left', 'left.by': 'member' }, value: 1 },
        { attributes: { fact: 'left', 'left.by': 'founder' }, value: 1 },
      ]),
    );
  });
});
