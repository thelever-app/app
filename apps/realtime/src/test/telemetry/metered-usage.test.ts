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
        deadlineHours: 8,
        fromAnother: false,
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
        { attributes: { fact: 'sent', 'deadline.hours': '8' }, value: 1 },
        { attributes: { fact: 'claimed' }, value: 2 },
        { attributes: { fact: 'finished' }, value: 1 },
        { attributes: { fact: 'shared', what: 'reminder' }, value: 1 },
        { attributes: { fact: 'closed', 'closed.by': 'deadline' }, value: 1 },
      ]),
    );
  });
});
