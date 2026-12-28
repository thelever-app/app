import type {
  RecordAnalyticsEvent,
  RecordAnalyticsEventInput,
} from '@thelever-app/analytics/published';
import type { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { TheLeverSharedEndpoint } from '../../thelever-share/thelever-shared.endpoint.ts';
import { bearer, composedHttpServer } from '../support/room-server.ts';

class KeptEvents implements RecordAnalyticsEvent {
  readonly events: RecordAnalyticsEventInput[] = [];
  async execute(event: RecordAnalyticsEventInput): Promise<void> {
    this.events.push(event);
  }
}

/** The status the endpoint answers to that body, sent by «ana». */
async function statusOf(endpoint: TheLeverSharedEndpoint, body: unknown): Promise<number> {
  let status = 0;
  const res = {
    locals: { identity: 'ana' },
    status(code: number) {
      status = code;
      return this;
    },
    end() {},
  } as unknown as Response;
  await endpoint.handle({ body } as Request, res);
  return status;
}

describe('POST /thelever-shares', () => {
  it.each(['shared', 'copied', 'dismissed', 'refused'] as const)(
    'should count that the player chose to share TheLever at the end of a game, and that it ended %s',
    async (outcome) => {
      // Arrange
      const kept = new KeptEvents();
      const endpoint = new TheLeverSharedEndpoint(kept, (command) => command());

      // Act
      const status = await statusOf(endpoint, { moment: 'game-end', outcome });

      // Assert
      expect(status).toBe(204);
      expect(kept.events).toEqual([
        { identity: 'ana', fact: { kind: 'thelever-shared', moment: 'game-end', outcome } },
      ]);
    },
  );

  it('should be a route of the room server for whoever finished the first access', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const counted = await request(server)
      .post('/thelever-shares')
      .set('Authorization', bearer('ana'))
      .send({ moment: 'game-end', outcome: 'copied' });
    const newcomer = await request(server)
      .post('/thelever-shares')
      .set('Authorization', bearer('newcomer'))
      .send({ moment: 'game-end', outcome: 'copied' });

    // Assert
    expect(counted.status).toBe(204);
    expect(newcomer.status).toBe(403);
  });

  it.each([
    ['a moment where TheLever is not shared', { moment: 'daily-result', outcome: 'shared' }],
    ['an outcome the device cannot tell', { moment: 'game-end', outcome: 'sent' }],
    ['anything else about what was shared', { moment: 'game-end', outcome: 'shared', to: 'x' }],
  ])('should refuse %s', async (_what, body) => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const counted = await request(server)
      .post('/thelever-shares')
      .set('Authorization', bearer('ana'))
      .send(body);

    // Assert
    expect(counted.status).toBe(400);
  });
});
