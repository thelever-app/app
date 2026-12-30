import { currentVersionOf, PUBLISHED_VERSIONS } from '@thelever-app/consent';
import { afterEach, describe, expect, it } from 'vitest';
import type { CountryLookup } from '../../first-access/country-lookup.ts';
import { recordMetrics } from '../support/recorded-metrics.ts';
import {
  bearer,
  JOIN_AVATAR,
  post,
  ROOM_CHOICES,
  startRoomServer,
} from '../support/room-server.ts';

/** Test data: an address in Spain, one in the United Kingdom and one in the United States. */
const COUNTRIES = new Map([
  ['198.51.100.10', 'ES'],
  ['198.51.100.20', 'GB'],
  ['198.51.100.30', 'US'],
]);

class FakeCountryLookup implements CountryLookup {
  readonly asked: (string | undefined)[] = [];
  countryOf(address: string | undefined): string | undefined {
    this.asked.push(address);
    return address === undefined ? undefined : COUNTRIES.get(address);
  }
}

/** The versions of the documents published now, which a newcomer accepts. */
const TERMS = currentVersionOf('terms-of-use', PUBLISHED_VERSIONS);
const CONSENT = currentVersionOf('game-consent', PUBLISHED_VERSIONS);

const recorded = recordMetrics();

const servers: Awaited<ReturnType<typeof startRoomServer>>[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) await server.stop();
});

async function server(countries = new FakeCountryLookup()) {
  const started = await startRoomServer({ countryLookup: countries });
  servers.push(started);
  return started;
}

/**
 * A call of a newcomer, who has not opened the app yet unless the test did, from that address
 * through the proxy.
 */
async function call(
  http: string,
  path: string,
  {
    body,
    from,
    as = 'newcomer',
  }: { readonly body?: object; readonly from?: string; readonly as?: string } = {},
) {
  return fetch(`${http}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: bearer(as),
      'Content-Type': 'application/json',
      // What the browser sent first, and then the address Google's proxy saw.
      ...(from && { 'X-Forwarded-For': `203.0.113.99, ${from}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
}

describe('the first access', () => {
  it('should begin in the region of the address the proxy saw, asking for the age', async () => {
    // Arrange
    const countries = new FakeCountryLookup();
    const { http } = await server(countries);

    // Act
    const response = await call(http, '/first-access', { from: '198.51.100.10' });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      region: 'eea',
      step: 'age',
      pending: ['terms-of-use', 'game-consent'],
      changed: [],
      current: { 'terms-of-use': TERMS, 'game-consent': CONSENT },
      underEighteen: true,
      monthOfBirthAskedFrom: new Date().getUTCFullYear() - 18,
      research: null,
    });
    // The players of the tests opened the app before, with no address of a known country.
    expect(countries.asked.at(-1)).toBe('198.51.100.10');
  });

  it('should ask for the documents after the age, and then let the player create a room', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.10' });

    // Act
    const afterAge = await call(http, '/first-access/age', { body: { birthYear: 1990 } });
    await call(http, '/first-access/documents', {
      body: { document: 'terms-of-use', version: TERMS },
    });
    const afterConsent = await call(http, '/first-access/documents', {
      body: { document: 'game-consent', version: CONSENT },
    });
    const created = await call(http, '/rooms', { body: { nickname: 'Ana', ...ROOM_CHOICES } });

    // Assert
    expect(await afterAge.json()).toMatchObject({ step: 'documents', underEighteen: false });
    expect(await afterConsent.json()).toMatchObject({ step: 'done', pending: [] });
    expect(created.status).toBe(201);
  });

  it('should not let anyone create a room before finishing it', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.10' });
    await call(http, '/first-access/age', { body: { birthYear: 1990 } });

    // Act
    const response = await call(http, '/rooms', { body: { nickname: 'Ana', ...ROOM_CHOICES } });

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'first-access-required' });
  });

  it('should not let anyone join a room or vote alone before finishing it', async () => {
    // Arrange: Ana finished it and hosts a room; the newcomer only declared the age.
    const { http } = await server();
    const { roomId } = await post(`${http}/rooms`, 'ana', { nickname: 'Ana', ...ROOM_CHOICES });
    await call(http, '/first-access', { from: '198.51.100.10' });
    await call(http, '/first-access/age', { body: { birthYear: 1990 } });

    // Act
    const joined = await call(http, `/rooms/${roomId}/players`, {
      body: { nickname: 'Luis', avatar: JOIN_AVATAR },
    });
    const voted = await call(http, '/dilemmas/seed-trolley-public/vote', {
      body: { optionId: 'any' },
    });

    // Assert
    expect(joined.status).toBe(403);
    expect(await joined.json()).toEqual({ code: 'first-access-required' });
    expect(voted.status).toBe(403);
    expect(await voted.json()).toEqual({ code: 'first-access-required' });
  });

  it('should stop who opens the app again from a blocked country', async () => {
    // Arrange: Ana finished it in Spain.
    const { http } = await server();
    const opened = (from: string) =>
      fetch(`${http}/first-access`, {
        headers: { Authorization: bearer('ana'), 'X-Forwarded-For': from },
      });
    await opened('198.51.100.10');

    // Act
    const status = await (await opened('198.51.100.20')).json();
    const created = await fetch(`${http}/rooms`, {
      method: 'POST',
      headers: { Authorization: bearer('ana'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'Ana', ...ROOM_CHOICES }),
    });

    // Assert
    expect(status).toMatchObject({ region: 'blocked', step: 'blocked-country' });
    expect(created.status).toBe(403);
    expect(await created.json()).toEqual({ code: 'first-access-required' });
  });

  it('should ask for the month of who may be under 18', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.10' });
    const turnsSixteen = new Date().getUTCFullYear() - 16;

    // Act
    const response = await call(http, '/first-access/age', { body: { birthYear: turnsSixteen } });

    // Assert
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ code: 'month-of-birth-needed' });
  });

  it('should never take the age a second time', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.30' });
    await call(http, '/first-access/age', {
      body: { birthYear: new Date().getUTCFullYear() - 10, birthMonth: 6 },
    });

    // Act
    const again = await call(http, '/first-access/age', { body: { birthYear: 1990 } });
    const status = await call(http, '/first-access');

    // Assert
    expect(again.status).toBe(409);
    expect(await again.json()).toEqual({ code: 'age-already-declared' });
    expect(await status.json()).toMatchObject({ step: 'under-minimum-age' });
  });

  it('should stop in a blocked country, where no document lets anyone through', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.20' });

    // Act
    const age = await call(http, '/first-access/age', { body: { birthYear: 1990 } });
    const terms = await call(http, '/first-access/documents', {
      body: { document: 'terms-of-use', version: TERMS },
    });

    // Assert
    expect(age.status).toBe(403);
    expect(await age.json()).toEqual({ code: 'blocked-country' });
    expect(terms.status).toBe(403);
    expect(await terms.json()).toEqual({ code: 'first-access-required' });
  });

  it('should not accept a version of a document that is not the current one', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { from: '198.51.100.10' });
    await call(http, '/first-access/age', { body: { birthYear: 1990 } });

    // Act
    const response = await call(http, '/first-access/documents', {
      body: { document: 'terms-of-use', version: TERMS + 1 },
    });

    // Assert
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'not-current-version' });
  });
});

/** The first accesses counted so far in this file, by `country region`. */
async function firstAccesses(): Promise<ReadonlyMap<string, number>> {
  const points = await recorded.pointsOf('thelever.first_accesses');
  return new Map(
    points.map(({ attributes, value }) => [
      `${String(attributes['country'])} ${String(attributes['region'])}`,
      Number(value),
    ]),
  );
}

describe('the first accesses by country', () => {
  it('should count each identity that opens the app for the first time once, with its country and region', async () => {
    // Arrange
    const { http } = await server();
    const before = await firstAccesses();

    // Act
    await call(http, '/first-access', { as: 'lucia', from: '198.51.100.10' });
    await call(http, '/first-access', { as: 'lucia', from: '198.51.100.10' });
    await call(http, '/first-access', { as: 'marco', from: '198.51.100.10' });
    await call(http, '/first-access', { as: 'nora', from: '198.51.100.20' });
    await call(http, '/first-access', { as: 'otto', from: '203.0.113.1' });

    // Assert
    const after = await firstAccesses();
    const counted = (key: string) => (after.get(key) ?? 0) - (before.get(key) ?? 0);
    expect(counted('ES eea')).toBe(2);
    expect(counted('GB blocked')).toBe(1);
    expect(counted('unknown rest-of-world')).toBe(1);
    expect(counted('US rest-of-world')).toBe(0);
  });
});
