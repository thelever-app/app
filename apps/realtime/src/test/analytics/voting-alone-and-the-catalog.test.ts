import type {
  AnalyticsFact,
  RecordAnalyticsEvent,
  RecordAnalyticsEventInput,
} from '@thelever-app/analytics/published';
import {
  AlreadyVotedError,
  type CastDailyVoteUseCase,
  type GetDailyDilemmasUseCase,
  type VoteAloneUseCase,
} from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import type { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { CatalogOpenedEndpoint } from '../../catalog/catalog.endpoints.ts';
import { CastDailyVoteEndpoint } from '../../daily-dilemmas/daily-dilemma.endpoints.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { VoteAloneEndpoint } from '../../rooms/http/vote-alone.endpoint.ts';
import { bearer, composedHttpServer } from '../support/room-server.ts';

class KeptEvents implements RecordAnalyticsEvent {
  readonly events: RecordAnalyticsEventInput[] = [];
  async execute(event: RecordAnalyticsEventInput): Promise<void> {
    this.events.push(event);
  }
}

const FAILING: RecordAnalyticsEvent = {
  execute: () => Promise.reject(new Error('the analytics database is down')),
};

const SEALS: SealProvider = { sealFor: async () => ({ underEighteen: false }) as never };

/** A use case of the votes, which only answers. */
const answering = (output?: unknown) => ({ execute: async () => output });
const alreadyVoted = {
  execute: () => Promise.reject(new AlreadyVotedError('test-dilemma', 1)),
};

function dailyVote(record: RecordAnalyticsEvent, cast: object = answering({})) {
  return new CastDailyVoteEndpoint(
    cast as unknown as CastDailyVoteUseCase,
    answering([]) as unknown as GetDailyDilemmasUseCase,
    SEALS,
    (command) => command(),
    record,
  );
}

function voteAlone(record: RecordAnalyticsEvent, vote: object = answering()) {
  return new VoteAloneEndpoint(vote as unknown as VoteAloneUseCase, SEALS, record, (command) =>
    command(),
  );
}

const DAILY_VOTE = {
  day: '2026-12-31',
  ambience: 'spicy',
  language: 'es',
  optionId: 'test-a',
  worldPrediction: [
    { optionId: 'test-a', share: 60 },
    { optionId: 'test-b', share: 40 },
  ],
};

/** The status the endpoint answers Ana with. */
async function call(endpoint: HttpEndpoint, req: Partial<Request>): Promise<number | undefined> {
  let answered: number | undefined;
  const res = {
    locals: { identity: 'ana' },
    status(code: number) {
      answered = code;
      return this;
    },
    json() {},
    end() {},
  } as unknown as Response;
  await endpoint.handle({ params: {}, query: {}, ...req } as Request, res);
  return answered;
}

const factsOf = ({ events }: KeptEvents): AnalyticsFact[] => events.map(({ fact }) => fact);

describe('The facts of voting alone', () => {
  it('should count a vote of the day given alone with its ambience and nothing else', async () => {
    // Arrange
    const kept = new KeptEvents();

    // Act
    await call(dailyVote(kept, answering({ offerReminder: false })), { body: DAILY_VOTE });

    // Assert
    expect(kept.events).toEqual([
      { identity: 'ana', fact: { kind: 'daily-voted-alone', ambience: 'spicy' } },
    ]);
  });

  it('should count a vote alone from the catalog without the vote nor the dilemma', async () => {
    // Arrange
    const kept = new KeptEvents();

    // Act
    await call(voteAlone(kept), {
      params: { publicId: 'test-public' },
      query: { for: 'catalog' },
      body: { optionId: 'test-a' },
    });

    // Assert
    expect(kept.events).toEqual([{ identity: 'ana', fact: { kind: 'catalog-voted-alone' } }]);
  });

  it('should count a vote alone from the link or the public page of a dilemma as its own fact, without the vote nor the dilemma', async () => {
    // Arrange
    const kept = new KeptEvents();

    // Act
    await call(voteAlone(kept), {
      params: { publicId: 'test-public' },
      body: { optionId: 'test-a' },
    });

    // Assert
    expect(kept.events).toEqual([{ identity: 'ana', fact: { kind: 'dilemma-voted-alone' } }]);
  });

  it('should count nothing the second time, when the vote is not taken', async () => {
    // Arrange
    const kept = new KeptEvents();

    // Act & Assert
    await expect(call(dailyVote(kept, alreadyVoted), { body: DAILY_VOTE })).rejects.toThrow(
      AlreadyVotedError,
    );
    await expect(
      call(voteAlone(kept, alreadyVoted), {
        params: { publicId: 'test-public' },
        query: { for: 'catalog' },
        body: { optionId: 'test-a' },
      }),
    ).rejects.toThrow(AlreadyVotedError);
    await expect(
      call(voteAlone(kept, alreadyVoted), {
        params: { publicId: 'test-public' },
        body: { optionId: 'test-a' },
      }),
    ).rejects.toThrow(AlreadyVotedError);
    expect(factsOf(kept)).toEqual([]);
  });

  it('should take the vote even if counting it fails', async () => {
    // Act
    const daily = await call(dailyVote(FAILING, answering({ offerReminder: false })), {
      body: DAILY_VOTE,
    });
    const catalog = await call(voteAlone(FAILING), {
      params: { publicId: 'test-public' },
      query: { for: 'catalog' },
      body: { optionId: 'test-a' },
    });
    const link = await call(voteAlone(FAILING), {
      params: { publicId: 'test-public' },
      body: { optionId: 'test-a' },
    });

    // Assert
    expect(daily).toBe(201);
    expect(catalog).toBe(204);
    expect(link).toBe(204);
  });
});

describe('POST /catalog/opened', () => {
  it('should count that the player opened the catalog', async () => {
    // Arrange
    const kept = new KeptEvents();

    // Act
    const status = await call(new CatalogOpenedEndpoint(kept, (command) => command()), {});

    // Assert
    expect(status).toBe(204);
    expect(kept.events).toEqual([{ identity: 'ana', fact: { kind: 'catalog-opened' } }]);
  });

  it('should be a route of the room server for whoever finished the first access', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const opened = await request(server)
      .post('/catalog/opened')
      .set('Authorization', bearer('ana'));
    const newcomer = await request(server)
      .post('/catalog/opened')
      .set('Authorization', bearer('newcomer'));

    // Assert
    expect(opened.status).toBe(204);
    expect(newcomer.status).toBe(403);
  });
});
