import { describe, expect, it } from 'vitest';
import { InMemoryGateLog } from '../../adapters/in-memory/in-memory-gate-log.ts';
import { InMemoryResearchRecords } from '../../adapters/in-memory/in-memory-research-records.ts';
import type { Contributor } from '../../domain/contributor.ts';
import {
  ContributeVoteAloneUseCase,
  type VoteAlone,
} from '../use-cases/contribute-vote-alone.use-case.ts';
import { DeleteOldResearchRecordsUseCase } from '../use-cases/delete-old-research-records.use-case.ts';
import { contributors, given, NOT_GIVEN, PLAYED_AT, RESEARCH_IDS } from './research-support.ts';

const VOTE: VoteAlone = {
  identity: 'identity-of-Ana',
  dilemma: { id: 'TestDilemma', version: 2 },
  option: 1,
  language: 'es',
  votedFrom: 'daily',
  worldPrediction: [
    { option: 0, percentage: 40 },
    { option: 1, percentage: 60 },
  ],
};

async function voteAlone(ana: Contributor, now = PLAYED_AT) {
  const records = new InMemoryResearchRecords();
  const gateLog = new InMemoryGateLog();
  await new ContributeVoteAloneUseCase(contributors({ Ana: ana }), records, gateLog, {
    now: () => now,
  }).execute(VOTE);
  return { records, decisions: gateLog.all };
}

describe('ContributeVoteAloneUseCase', () => {
  it('should let in the vote of who has given the research consent', async () => {
    // Act
    const { records } = await voteAlone(given('Ana'));

    // Assert
    expect(records.all.map(({ event }) => event)).toEqual([
      {
        kind: 'dilemma-voted-alone',
        schemaVersion: '1.0.0',
        date: '2026-12-30',
        partOfDay: 'evening',
        researchId: RESEARCH_IDS.Ana,
        consent: { whenPlaying: 1, onEntering: 1 },
        dilemma: { id: 'TestDilemma', version: 2 },
        option: 1,
        language: 'es',
        votedFrom: 'daily',
        worldPrediction: VOTE.worldPrediction,
      },
    ]);
  });

  it.each([
    ['without the research consent', NOT_GIVEN, 'no-consent'],
    ['under 18', { ...given('Ana'), adultWhenPlaying: false }, 'under-eighteen'],
  ] as const)('should leave out the vote of who is %s', async (_, ana, reason) => {
    // Act
    const { records, decisions } = await voteAlone(ana);

    // Assert
    expect(records.all).toEqual([]);
    expect(decisions).toEqual([
      { on: '2026-12-30', from: 'alone', outcome: 'left-out', reason, events: 1 },
    ]);
  });
});

describe('DeleteOldResearchRecordsUseCase', () => {
  it.each([
    ['2031-12-29T23:59:00Z', 0],
    ['2031-12-30T00:00:00Z', 1],
  ])('should delete by %s, of a record that entered on 2026-12-30, %i', async (now, deleted) => {
    // Arrange
    const { records } = await voteAlone(given('Ana'));

    // Act
    const output = await new DeleteOldResearchRecordsUseCase(records, {
      now: () => new Date(now),
    }).execute();

    // Assert
    expect(output).toEqual({ deleted });
  });
});
