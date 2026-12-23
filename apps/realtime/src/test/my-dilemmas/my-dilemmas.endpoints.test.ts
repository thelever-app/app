import {
  GetCreatorBlockUseCase,
  ListMyDilemmasUseCase,
  PublishDilemmaUseCase,
} from '@thelever-app/dilemmas';
import {
  InMemoryBlockedCreators,
  InMemoryDailyRequests,
  InMemoryDilemmaRepository,
} from '@thelever-app/dilemmas/in-memory';
import { InMemoryDilemmaLikes, InMemoryDilemmaPlays } from '@thelever-app/game/in-memory';
import { ScriptedDilemmaFilter } from '@thelever-app/moderation/in-memory';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.ts';
import { playedDilemmas } from '../../composition/my-dilemmas.ts';
import { httpErrorHandler } from '../../http/error-handler.ts';
import {
  ListMyDilemmasEndpoint,
  PublishDilemmaEndpoint,
} from '../../my-dilemmas/my-dilemmas.endpoints.ts';
import { errorCodeOf } from '../../rooms/error-codes.ts';
import { accountTokenOf, tokenOf } from '../support/fake-token-verifier.ts';
import { onLoopback } from '../support/loopback.ts';
import { startRoomServer } from '../support/room-server.ts';

const servers: Awaited<ReturnType<typeof startRoomServer>>[] = [];

afterEach(async () => {
  vi.useRealTimers();
  for (const server of servers.splice(0)) await server.stop();
});

async function server(dilemmaFilter = new ScriptedDilemmaFilter()) {
  const started = await startRoomServer({ dilemmaFilter });
  servers.push(started);
  return started;
}

async function call(
  http: string,
  method: string,
  path: string,
  token: string,
  body?: object,
): Promise<Response> {
  return fetch(`${http}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body && { body: JSON.stringify(body) }),
  });
}

const WRITTEN = {
  text: '¿Le dirías a tu amigo que su pareja le engaña?',
  options: [{ text: 'Sí' }, { text: 'No' }],
  language: 'es',
};

async function created(http: string): Promise<string> {
  const response = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), WRITTEN);
  const { dilemmaId } = (await response.json()) as { dilemmaId: string };
  return dilemmaId;
}

async function publish(http: string, dilemmaId: string): Promise<Response> {
  return call(http, 'POST', `/my-dilemmas/${dilemmaId}/publish`, accountTokenOf('ana'), {
    language: 'es',
  });
}

/** A dilemma of Ana, as she opens it. */
async function read(http: string, dilemmaId: string): Promise<unknown> {
  const path = `/my-dilemmas/${dilemmaId}?language=es`;
  return (await call(http, 'GET', path, accountTokenOf('ana'))).json();
}

describe('My dilemmas', () => {
  it('should review and classify what a player wrote before saving it', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, 'POST', '/my-dilemmas/preview', accountTokenOf('ana'), {
      text: WRITTEN.text,
      options: ['Sí', 'No'],
      language: 'es',
    });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      verdict: 'approved',
      reasons: [],
      classification: { language: 'es', minimumAge: 16 },
      adultsOnlyForAMinor: false,
    });
  });

  it('should give the words that name a real person, to offer the gap in their place', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.when('Marta', {
      verdict: 'rejected',
      reasons: [
        { rule: 'identifiable-real-person', facts: 'Nombra a una persona.', named: 'Marta' },
      ],
    });
    const { http } = await server(filter);

    // Act
    const response = await call(http, 'POST', '/my-dilemmas/preview', accountTokenOf('ana'), {
      text: '¿Le guardarías un secreto a Marta?',
      options: ['Sí', 'No'],
      language: 'es',
    });

    // Assert
    expect(await response.json()).toMatchObject({
      verdict: 'rejected',
      reasons: [{ rule: 'identifiable-real-person', named: 'Marta' }],
    });
  });

  it('should give what the filter corrected of the spelling', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.when('aver', { spelling: { from: 'aver', to: 'a ver' } });
    const { http } = await server(filter);

    // Act
    const response = await call(http, 'POST', '/my-dilemmas/preview', accountTokenOf('ana'), {
      text: '¿Vas aver a Marta?',
      options: ['Sí', 'No'],
      language: 'es',
    });

    // Assert
    expect(await response.json()).toMatchObject({
      corrected: { text: '¿Vas a ver a Marta?', options: ['Sí', 'No'] },
    });
  });

  it('should not offer a correction too long to be saved', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.when('aver', { spelling: { from: 'aver', to: 'a ver'.repeat(100) } });
    const { http } = await server(filter);

    // Act
    const response = await call(http, 'POST', '/my-dilemmas/preview', accountTokenOf('ana'), {
      text: '¿Vas aver a Marta?',
      options: ['Sí', 'No'],
      language: 'es',
    });

    // Assert
    expect(await response.json()).toMatchObject({ corrected: null });
  });

  it('should save a private dilemma and list it among those of the player', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), WRITTEN);

    // Assert
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      result: 'saved',
      changed: true,
      status: 'approved',
      changesInReview: false,
    });
    const list = await call(http, 'GET', '/my-dilemmas?language=es', accountTokenOf('ana'));
    expect(await list.json()).toMatchObject({
      dilemmas: [{ text: WRITTEN.text, status: 'private', changesInReview: false }],
    });
  });

  it('should save nothing the filter rejects, and say why', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.when('engaña', {
      verdict: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'Insulta a alguien.' }],
    });
    const { http } = await server(filter);

    // Act
    const response = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), WRITTEN);

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      result: 'rejected',
      reasons: [{ rule: 'offensive-content' }],
    });
    const list = await call(http, 'GET', '/my-dilemmas?language=es', accountTokenOf('ana'));
    expect(await list.json()).toEqual({ dilemmas: [], blocked: null });
  });

  it('should give a dilemma of the player with how it is doing', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(
      http,
      'GET',
      `/my-dilemmas/${dilemmaId}?language=es`,
      accountTokenOf('ana'),
    );

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      dilemmaId,
      text: WRITTEN.text,
      status: 'private',
      changesInReview: null,
      rejection: null,
      statistics: { games: 0, answers: 0, topReactions: [], voteSplit: null },
    });
  });

  it('should save the changes of a dilemma of the player', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(http, 'PUT', `/my-dilemmas/${dilemmaId}`, accountTokenOf('ana'), {
      ...WRITTEN,
      options: [{ text: 'Sí, hoy' }, { text: 'No' }],
    });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ result: 'saved', dilemmaId, changed: true });
  });

  it('should not show a dilemma to anyone but who created it', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(
      http,
      'GET',
      `/my-dilemmas/${dilemmaId}?language=es`,
      accountTokenOf('luis'),
    );

    // Assert
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: 'dilemma-not-found' });
  });

  it('should delete a dilemma of the player', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(http, 'DELETE', `/my-dilemmas/${dilemmaId}`, accountTokenOf('ana'));

    // Assert
    expect(response.status).toBe(204);
    const list = await call(http, 'GET', '/my-dilemmas?language=es', accountTokenOf('ana'));
    expect(await list.json()).toEqual({ dilemmas: [], blocked: null });
  });

  it('should discard nothing of a dilemma without changes in review', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(
      http,
      'POST',
      `/my-dilemmas/${dilemmaId}/discard-changes`,
      accountTokenOf('ana'),
    );

    // Assert
    expect(response.status).toBe(204);
  });

  it('should publish a dilemma, which is in exploration until enough players play it', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await publish(http, dilemmaId);

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: 'published', status: 'in-exploration' });
    expect(await read(http, dilemmaId)).toMatchObject({
      visibility: 'public',
      status: 'in-exploration',
      canBePublished: false,
      exploration: { players: 0, needed: 50 },
    });
    const list = await call(http, 'GET', '/my-dilemmas?language=es', accountTokenOf('ana'));
    expect(await list.json()).toMatchObject({
      dilemmas: [{ status: 'in-exploration', exploration: { players: 0, needed: 50 } }],
    });
  });

  it('should publish nothing the filter rejects, and say why', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    const { http } = await server(filter);
    const dilemmaId = await created(http);
    filter.when('engaña', {
      verdict: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'Insulta a alguien.' }],
    });

    // Act
    const response = await publish(http, dilemmaId);

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      result: 'rejected',
      reasons: [{ rule: 'offensive-content' }],
    });
    expect(await read(http, dilemmaId)).toMatchObject({ visibility: 'private', status: 'private' });
  });

  it('should leave a doubtful one waiting for a person, until its creator cancels', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    const { http } = await server(filter);
    const dilemmaId = await created(http);
    filter.when('engaña', {
      verdict: 'doubtful',
      reasons: [{ rule: 'offensive-content', facts: 'Puede ofender.' }],
    });

    // Act
    const published = await publish(http, dilemmaId);
    const waiting = await read(http, dilemmaId);
    const cancelled = await call(
      http,
      'POST',
      `/my-dilemmas/${dilemmaId}/cancel-publication`,
      accountTokenOf('ana'),
    );

    // Assert
    expect(await published.json()).toEqual({ result: 'published', status: 'in-review' });
    expect(waiting).toMatchObject({ visibility: 'private', status: 'publication-in-review' });
    expect(cancelled.status).toBe(204);
    expect(await read(http, dilemmaId)).toMatchObject({ status: 'private', canBePublished: true });
  });

  it('should not publish a dilemma twice', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);
    await publish(http, dilemmaId);

    // Act
    const response = await publish(http, dilemmaId);

    // Assert
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'dilemma-not-publishable' });
  });

  it('should make a public dilemma private again', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);
    await publish(http, dilemmaId);

    // Act
    const response = await call(
      http,
      'POST',
      `/my-dilemmas/${dilemmaId}/make-private`,
      accountTokenOf('ana'),
    );

    // Assert
    expect(response.status).toBe(204);
    expect(await read(http, dilemmaId)).toMatchObject({ visibility: 'private', status: 'private' });
  });

  it('should keep the translation a player corrects, as reviewed', async () => {
    // Arrange
    const { http } = await server();
    const dilemmaId = await created(http);

    // Act
    const response = await call(
      http,
      'PUT',
      `/my-dilemmas/${dilemmaId}/translations/fr`,
      accountTokenOf('ana'),
      { text: 'Le dirais-tu à ton ami ?', options: ['Oui', 'Non'], language: 'es' },
    );

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: 'saved' });
    const { translations } = (await read(http, dilemmaId)) as { translations: object[] };
    expect(translations).toHaveLength(6);
    expect(translations).toContainEqual({
      language: 'fr',
      text: 'Le dirais-tu à ton ami ?',
      options: ['Oui', 'Non'],
      translation: 'reviewed',
      review: null,
    });
  });

  it('should keep no correction the filter rejects, nor one with another number of options', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.when('insulte', {
      verdict: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'Insulta a alguien.' }],
    });
    const { http } = await server(filter);
    const path = `/my-dilemmas/${await created(http)}/translations/fr`;

    // Act
    const rejected = await call(http, 'PUT', path, accountTokenOf('ana'), {
      text: 'Une insulte ?',
      options: ['Oui', 'Non'],
      language: 'es',
    });
    const mismatched = await call(http, 'PUT', path, accountTokenOf('ana'), {
      text: 'Une question ?',
      options: ['Oui', 'Non', 'Peut-être'],
      language: 'es',
    });

    // Assert
    expect(await rejected.json()).toMatchObject({
      result: 'rejected',
      reasons: [{ rule: 'offensive-content' }],
    });
    expect(mismatched.status).toBe(400);
    expect(await mismatched.json()).toEqual({ code: 'invalid-message' });
  });

  it('should answer daily-limit once the player reached the daily limit of saves', async () => {
    // Arrange: 10 saves a minute, for 2 minutes of the same day.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
    const { http } = await server();
    for (let saved = 0; saved < 20; saved += 1) {
      if (saved === 10) vi.setSystemTime(new Date('2026-12-17T10:01:01Z'));
      const response = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), {
        ...WRITTEN,
        text: `${WRITTEN.text} ${saved}`,
      });
      expect(response.status).toBe(201);
    }
    vi.setSystemTime(new Date('2026-12-17T10:02:02Z'));

    // Act
    const response = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), WRITTEN);

    // Assert
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ code: 'daily-limit' });
  });

  it('should answer review-unavailable while the filter cannot review', async () => {
    // Arrange
    const filter = new ScriptedDilemmaFilter();
    filter.unavailable();
    const { http } = await server(filter);

    // Act
    const preview = await call(http, 'POST', '/my-dilemmas/preview', accountTokenOf('ana'), {
      text: WRITTEN.text,
      options: ['Sí', 'No'],
      language: 'es',
    });
    const saved = await call(http, 'POST', '/my-dilemmas', accountTokenOf('ana'), WRITTEN);

    // Assert
    expect(preview.status).toBe(503);
    expect(await preview.json()).toEqual({ code: 'review-unavailable' });
    expect(saved.status).toBe(503);
    expect(await saved.json()).toEqual({ code: 'review-unavailable' });
  });

  it('should ask for an account', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, 'GET', '/my-dilemmas?language=es', tokenOf('ana'));

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'account-required' });
  });
});

describe('My dilemmas of a player the curation team blocked', () => {
  /** The list of Ana, whom the team blocked, and her attempt to publish. */
  async function blockedAna() {
    const blockedCreators = new InMemoryBlockedCreators();
    await blockedCreators.block('ana', {
      facts: { es: 'Insulta a varias personas.', en: 'It insults several people.' },
      rule: '4.2',
      decidedAt: new Date('2026-12-20T10:00:00Z'),
    });
    const repository = new InMemoryDilemmaRepository();
    const played = playedDilemmas({
      dilemmaPlays: new InMemoryDilemmaPlays(),
      likes: new InMemoryDilemmaLikes(),
    });
    const clock = { now: () => new Date('2026-12-21T10:00:00Z') };
    return onLoopback(
      createApp(
        [
          new ListMyDilemmasEndpoint(
            new ListMyDilemmasUseCase(repository, played, 50),
            new GetCreatorBlockUseCase(blockedCreators),
          ),
          new PublishDilemmaEndpoint(
            new PublishDilemmaUseCase({
              repository,
              blockedCreators,
              reviewer: {
                review: async () => {
                  throw new Error('TestNotAsked');
                },
              },
              doubtful: { send: async () => {} },
              transaction: (work) => work(),
              clock,
              dailyRequests: new InMemoryDailyRequests(),
              dailyLimit: 20,
            }),
            {
              sealFor: async () => ({
                gameConsentVersion: 'test-consent',
                researchConsentVersion: null,
                commercialLicenceConsentVersion: null,
                underEighteen: false,
                objectsToAnalytics: false,
              }),
            },
          ),
        ],
        {
          authenticate: (_req, res, next) => {
            res.locals.identity = 'ana';
            res.locals.hasAccount = true;
            next();
          },
          errorHandler: httpErrorHandler(errorCodeOf),
          webOrigins: [],
        },
      ),
    );
  }

  it('should say why, in the language of their app', async () => {
    // Arrange
    const app = await blockedAna();

    // Act
    const response = await request(app).get('/my-dilemmas?language=en');

    // Assert
    expect(response.body).toEqual({
      dilemmas: [],
      blocked: {
        facts: 'It insults several people.',
        rule: '4.2',
        decidedAt: '2026-12-20T10:00:00.000Z',
      },
    });
  });

  it('should answer creator-blocked to what they cannot do', async () => {
    // Arrange
    const app = await blockedAna();

    // Act
    const response = await request(app)
      .post('/my-dilemmas/TestDilemma/publish')
      .send({ language: 'es' });

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'creator-blocked' });
  });
});
