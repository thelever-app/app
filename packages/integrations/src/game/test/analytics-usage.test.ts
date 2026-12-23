import type {
  RecordAnalyticsEvent,
  RecordAnalyticsEventInput,
} from '@thelever-app/analytics/published';
import { describe, expect, it } from 'vitest';
import { AnalyticsUsage } from '../analytics-usage.ts';

const digestOfLink = (sentGameId: string) => `TestDigestOf${sentGameId}`;

/** Keeps what it is asked to record. */
function recording(): {
  readonly record: RecordAnalyticsEvent;
  readonly recorded: RecordAnalyticsEventInput[];
} {
  const recorded: RecordAnalyticsEventInput[] = [];
  const record = {
    execute: async (input: RecordAnalyticsEventInput) => {
      recorded.push(input);
    },
  } as unknown as RecordAnalyticsEvent;
  return { record, recorded };
}

describe('AnalyticsUsage with the sent games', () => {
  it('records the closing of a sent game for each member who claimed a nickname', async () => {
    const { record, recorded } = recording();

    await new AnalyticsUsage(record, digestOfLink).record({
      kind: 'sent-game-closed',
      identities: ['ana', 'luis'],
      sentGameId: 'sent-1',
      by: 'everyone',
      members: 4,
      msToClose: 3_600_000,
    });

    expect(recorded).toEqual(
      ['ana', 'luis'].map((identity) => ({
        identity,
        fact: {
          kind: 'sent-game-closed',
          sentGameId: digestOfLink('sent-1'),
          by: 'everyone',
          members: 4,
          msToClose: 3_600_000,
        },
      })),
    );
  });

  it('records the sending, a nickname claimed, a member who finished and a share for who did it', async () => {
    const { record, recorded } = recording();
    const usage = new AnalyticsUsage(record, digestOfLink);

    await usage.record({
      kind: 'sent-game-sent',
      identity: 'ana',
      sentGameId: 'sent-1',
      members: 3,
      deadlineHours: 24,
      fromAnother: true,
      fromDilemma: null,
      fromRoom: true,
    });
    await usage.record({ kind: 'sent-game-claimed', identity: 'luis', sentGameId: 'sent-1' });
    await usage.record({ kind: 'sent-game-finished', identity: 'luis', sentGameId: 'sent-1' });
    await usage.record({
      kind: 'sent-game-shared',
      identity: 'luis',
      sentGameId: 'sent-1',
      what: 'result',
    });

    expect(recorded.map(({ identity, fact }) => [identity, fact.kind])).toEqual([
      ['ana', 'sent-game-sent'],
      ['luis', 'sent-game-claimed'],
      ['luis', 'sent-game-finished'],
      ['luis', 'sent-game-shared'],
    ]);
  });

  it('records the result whose dilemma was sent to a group', async () => {
    const { record, recorded } = recording();
    const usage = new AnalyticsUsage(record, digestOfLink);

    await usage.record({
      kind: 'sent-game-sent',
      identity: 'ana',
      sentGameId: 'sent-1',
      members: 2,
      deadlineHours: 72,
      fromAnother: false,
      fromDilemma: 'room',
      fromRoom: false,
    });

    expect(recorded[0]?.fact).toMatchObject({
      fromAnother: false,
      fromDilemma: 'room',
      fromRoom: false,
    });
  });

  it('keeps the digest of the id of the link, which ties the events together but never opens the game', async () => {
    const { record, recorded } = recording();

    await new AnalyticsUsage(record, digestOfLink).record({
      kind: 'sent-game-claimed',
      identity: 'luis',
      sentGameId: 'sent-1',
    });

    const kept = (recorded[0]!.fact as { sentGameId: string }).sentGameId;
    expect(kept).not.toBe('sent-1');
    expect(kept).toBe(digestOfLink('sent-1'));
  });
});

describe('AnalyticsUsage with the leagues', () => {
  it('records each fact of a league for who did it, with the digest of its link', async () => {
    const { record, recorded } = recording();
    const usage = new AnalyticsUsage(record, digestOfLink);

    await usage.record({
      kind: 'league-founded',
      identity: 'ana',
      leagueId: 'league-1',
      dailyDilemmas: ['classic', 'spicy'],
    });
    await usage.record({ kind: 'league-joined', identity: 'luis', leagueId: 'league-1' });
    await usage.record({
      kind: 'league-answered',
      identity: 'luis',
      leagueId: 'league-1',
      playing: 2,
    });
    await usage.record({ kind: 'league-reminded', identity: 'luis', leagueId: 'league-1' });
    await usage.record({
      kind: 'league-left',
      identity: 'luis',
      leagueId: 'league-1',
      by: 'founder',
    });

    const leagueId = 'TestDigestOfleague-1';
    expect(recorded).toEqual([
      {
        identity: 'ana',
        fact: {
          kind: 'league-founded',
          leagueId,
          dailyDilemmas: ['classic', 'spicy'],
        },
      },
      { identity: 'luis', fact: { kind: 'league-joined', leagueId } },
      { identity: 'luis', fact: { kind: 'league-answered', leagueId, playing: 2 } },
      { identity: 'luis', fact: { kind: 'league-reminded', leagueId } },
      { identity: 'luis', fact: { kind: 'league-left', leagueId, by: 'founder' } },
    ]);
  });
});
