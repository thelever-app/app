import type { AnalyticsEvent } from '@thelever-app/analytics';
import { describeAnalyticsEventRepositoryContract } from '@thelever-app/analytics/contracts';
import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { inTransaction } from '../../transaction.ts';
import { PostgresAnalyticsEventRepository } from '../postgres-analytics-event-repository.ts';

const database = useTestDatabase<Database>();

describeAnalyticsEventRepositoryContract('PostgresAnalyticsEventRepository', async () => {
  await emptyTables(database.db());
  return new PostgresAnalyticsEventRepository(database.db());
});

function eventOf(id: string): AnalyticsEvent {
  return {
    id,
    identity: 'identity-1',
    occurredAt: new Date('2026-11-23T10:00:00Z'),
    fact: { kind: 'room-created', roomId: 'room-1' },
  };
}

describe('PostgresAnalyticsEventRepository inside a command', () => {
  it('should keep the command going when recording an event fails', async () => {
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());

    await inTransaction(database.db(), async () => {
      await repository.record(eventOf('event-1'));
      await expect(repository.record(eventOf('event-1'))).rejects.toThrow();
      await repository.record(eventOf('event-2'));
    });

    const kept = await repository.ofIdentity('identity-1');
    expect(kept.map(({ id }) => id)).toEqual(['event-1', 'event-2']);
  });
});

describe('PostgresAnalyticsEventRepository with the sent games', () => {
  it('should keep every kind of event of a sent game', async () => {
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());
    const facts: AnalyticsEvent['fact'][] = [
      {
        kind: 'sent-game-sent',
        sentGameId: 'sent-1',
        members: 4,
        deadlineHours: 24,
        fromAnother: false,
        fromDilemma: 'daily',
        fromRoom: false,
      },
      { kind: 'sent-game-claimed', sentGameId: 'sent-1' },
      { kind: 'sent-game-finished', sentGameId: 'sent-1' },
      { kind: 'sent-game-closed', sentGameId: 'sent-1', by: 'deadline', members: 4, msToClose: 1 },
      { kind: 'sent-game-shared', sentGameId: 'sent-1', what: 'reminder' },
    ];

    for (const [index, fact] of facts.entries()) {
      await repository.record({ ...eventOf(`event-${index}`), fact });
    }

    const kept = await repository.ofIdentity('identity-1');
    expect(kept.map(({ fact }) => fact.kind)).toEqual(facts.map(({ kind }) => kind));
  });
});

describe('PostgresAnalyticsEventRepository with the feedback', () => {
  it('should keep that the player was asked for feedback, and where', async () => {
    // Arrange
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());
    const offered: AnalyticsEvent = {
      ...eventOf('event-1'),
      fact: { kind: 'feedback-offered', moment: 'daily-result' },
    };

    // Act
    await repository.record(offered);

    // Assert
    expect(await repository.ofIdentity('identity-1')).toEqual([offered]);
  });
});

describe('PostgresAnalyticsEventRepository with the install offer', () => {
  it('should keep that the player was offered to install TheLever at the end of a game, and installed it', async () => {
    // Arrange
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());
    const offered: AnalyticsEvent = {
      ...eventOf('event-1'),
      fact: { kind: 'install-offered', moment: 'game-end' },
    };
    const accepted: AnalyticsEvent = {
      ...eventOf('event-2'),
      occurredAt: new Date('2026-11-23T10:01:00Z'),
      fact: { kind: 'install-accepted', moment: 'game-end' },
    };

    // Act
    await repository.record(offered);
    await repository.record(accepted);

    // Assert
    expect(await repository.ofIdentity('identity-1')).toEqual([offered, accepted]);
  });
});

describe('PostgresAnalyticsEventRepository with TheLever shared', () => {
  it('should keep that the player chose to share TheLever at the end of a game, and how it ended', async () => {
    // Arrange
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());
    const facts: AnalyticsEvent['fact'][] = [
      { kind: 'thelever-shared', moment: 'game-end', outcome: 'shared' },
      { kind: 'thelever-shared', moment: 'game-end', outcome: 'dismissed' },
    ];

    // Act
    for (const [index, fact] of facts.entries()) {
      await repository.record({
        ...eventOf(`event-${index}`),
        occurredAt: new Date(`2026-12-28T10:0${index}:00Z`),
        fact,
      });
    }

    // Assert
    expect((await repository.ofIdentity('identity-1')).map(({ fact }) => fact)).toEqual(facts);
  });
});

describe('PostgresAnalyticsEventRepository with the votes alone and the catalog', () => {
  it('should keep that the player voted alone, also a dilemma from its link, and opened the catalog', async () => {
    // Arrange
    await emptyTables(database.db());
    const repository = new PostgresAnalyticsEventRepository(database.db());
    const facts: AnalyticsEvent['fact'][] = [
      { kind: 'daily-voted-alone', ambience: 'spicy' },
      { kind: 'catalog-opened' },
      { kind: 'catalog-voted-alone' },
      { kind: 'dilemma-voted-alone' },
    ];

    // Act
    for (const [index, fact] of facts.entries()) {
      await repository.record({ ...eventOf(`event-${index}`), fact });
    }

    // Assert
    expect((await repository.ofIdentity('identity-1')).map(({ fact }) => fact)).toEqual(facts);
  });
});
