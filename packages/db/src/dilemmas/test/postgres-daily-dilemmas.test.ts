import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresDailySchedule } from '../postgres-daily-schedule.ts';
import { PostgresDailyVoteRepository } from '../postgres-daily-vote-repository.ts';
import { PostgresDilemmaRepository } from '../postgres-dilemma-repository.ts';
import { Dilemma } from '@thelever-app/dilemmas';

const database = useTestDatabase<Database>();

/** A curated dilemma with ids of its own, so the schedule can point at it. */
function curated(id: string): Dilemma {
  let next = 0;
  const ids = [id, `${id}-a`, `${id}-b`, `${id}-public`];
  return Dilemma.create(
    {
      text: 'TestText',
      language: 'es',
      name: 'TestName',
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    { generate: () => ids[next++]! },
  );
}

describe('PostgresDailySchedule', () => {
  it('should find the dilemma of each day and ambience, and keep only the last schedule', async () => {
    await emptyTables(database.db());
    const dilemmas = new PostgresDilemmaRepository(database.db());
    for (const id of ['TestClassic', 'TestSpicy', 'TestOther']) await dilemmas.save(curated(id));
    const schedule = new PostgresDailySchedule(database.db());
    await schedule.replace([{ day: '2026-12-10', ambience: 'classic', dilemmaId: 'TestOther' }]);

    await schedule.replace([
      { day: '2026-12-10', ambience: 'classic', dilemmaId: 'TestClassic' },
      { day: '2026-12-10', ambience: 'spicy', dilemmaId: 'TestSpicy' },
    ]);

    expect(await schedule.find('2026-12-10', 'classic')).toBe('TestClassic');
    expect(await schedule.find('2026-12-10', 'spicy')).toBe('TestSpicy');
    expect(await schedule.find('2026-12-11', 'classic')).toBeUndefined();
  });
});

describe('PostgresDailyVoteRepository', () => {
  const vote = {
    identity: 'TestIdentity',
    day: '2026-12-10',
    ambience: 'classic' as const,
    dilemmaId: 'TestClassic',
    version: 2,
    position: 1,
    worldPrediction: [40, 60],
    worldSeen: false,
    keptUntil: new Date('2026-12-12T12:00:00.123Z'),
  };

  it('should give back the vote as it was saved', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());

    await votes.save(vote);

    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toEqual(vote);
    expect(await votes.find('TestIdentity', 'TestClassic', 1)).toBeUndefined();
    expect(await votes.findOf('TestIdentity')).toEqual([vote]);
  });

  it('should keep whether its player saw how the world voted it', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());
    await votes.save({ ...vote, worldPrediction: null });

    await votes.save({ ...vote, worldPrediction: null, worldSeen: true });

    expect((await votes.find('TestIdentity', 'TestClassic', 2))?.worldSeen).toBe(true);
  });

  it('should not lose the prediction nor the mark of the world result seen to a copy read before them', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());
    const read = { ...vote, worldPrediction: null };
    await votes.save(read);
    await votes.save({ ...read, worldPrediction: [40, 60] });

    await votes.save({ ...read, worldSeen: true });

    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toEqual({
      ...vote,
      worldPrediction: [40, 60],
      worldSeen: true,
    });
  });

  it('should take as it comes a new vote to the same version on another day', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());
    await votes.save({ ...vote, worldSeen: true });
    const again = { ...vote, day: '2026-12-17', worldPrediction: null, worldSeen: false };

    await votes.save(again);

    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toEqual(again);
  });

  it('should find every vote of a day and ambience', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());
    await votes.save(vote);
    await votes.save({ ...vote, identity: 'TestOther' });
    await votes.save({ ...vote, identity: 'TestThird', day: '2026-12-11' });
    await votes.save({ ...vote, identity: 'TestFourth', ambience: 'spicy' });

    expect(await votes.findOfDay('2026-12-10', 'classic')).toEqual([
      vote,
      { ...vote, identity: 'TestOther' },
    ]);
  });

  it('should forget the votes kept until before an instant, and those of an identity', async () => {
    await emptyTables(database.db());
    const votes = new PostgresDailyVoteRepository(database.db());
    await votes.save(vote);
    await votes.save({
      ...vote,
      identity: 'TestOther',
      keptUntil: new Date('2026-12-13T12:00:00Z'),
    });
    await votes.save({
      ...vote,
      identity: 'TestThird',
      keptUntil: new Date('2026-12-14T12:00:00Z'),
    });

    expect(await votes.forgetKeptUntilBefore(new Date('2026-12-13T00:00:00Z'))).toBe(1);
    await votes.forgetOf('TestOther');

    expect(await votes.find('TestIdentity', 'TestClassic', 2)).toBeUndefined();
    expect(await votes.find('TestOther', 'TestClassic', 2)).toBeUndefined();
    expect(await votes.find('TestThird', 'TestClassic', 2)).toBeDefined();
  });
});
