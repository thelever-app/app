import { ScriptedDilemmaFilter } from '@thelever-app/moderation/in-memory';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountTokenOf, tokenOf } from '../support/fake-token-verifier.ts';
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
    const list = await call(http, 'GET', '/my-dilemmas', accountTokenOf('ana'));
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
    const list = await call(http, 'GET', '/my-dilemmas', accountTokenOf('ana'));
    expect(await list.json()).toEqual({ dilemmas: [] });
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
    const list = await call(http, 'GET', '/my-dilemmas', accountTokenOf('ana'));
    expect(await list.json()).toEqual({ dilemmas: [] });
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
    const response = await call(http, 'GET', '/my-dilemmas', tokenOf('ana'));

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'account-required' });
  });
});
