import { DATASET_CONSENT_VERSIONS } from '@thelever-app/consent';
import { afterEach, describe, expect, it } from 'vitest';
import { recordMetrics } from '../support/recorded-metrics.ts';
import { bearer, startRoomServer } from '../support/room-server.ts';

const recorded = recordMetrics();

const servers: Awaited<ReturnType<typeof startRoomServer>>[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) await server.stop();
});

/** Every address is in Spain, where the minimum age is 16. */
const IN_SPAIN = { countryOf: () => 'ES' };

async function server() {
  const started = await startRoomServer({ countryLookup: IN_SPAIN });
  servers.push(started);
  return started;
}

async function call(
  http: string,
  path: string,
  {
    body,
    as = 'ana',
    headers = {},
  }: {
    readonly body?: object;
    readonly as?: string;
    readonly headers?: Readonly<Record<string, string>>;
  } = {},
) {
  return fetch(`${http}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { ...headers, Authorization: bearer(as), 'Content-Type': 'application/json' },
    ...(body && { body: JSON.stringify(body) }),
  });
}

/** What the app sends when an adult continues from the research question. */
function answer(overrides: object = {}) {
  return {
    research: false,
    commercialLicence: false,
    shownAsGiven: [],
    shown: DATASET_CONSENT_VERSIONS,
    moment: 'first-access',
    language: 'es',
    globalPrivacyControl: false,
    ...overrides,
  };
}

describe('the research question', () => {
  it('should be still to ask to an adult who finished the first access', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const status = await (await call(http, '/first-access')).json();

    // Assert
    expect(status).toMatchObject({
      step: 'done',
      research: {
        given: [],
        answered: false,
        reminderDue: true,
        current: DATASET_CONSENT_VERSIONS,
      },
    });
  });

  it('should be answered without giving anything, and counted as not given', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent', { body: answer() });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      step: 'done',
      research: { given: [], answered: true, reminderDue: true },
    });
    expect(await recorded.pointsOf('thelever.dataset_consents')).toEqual([
      expect.objectContaining({
        attributes: {
          consent: 'research',
          outcome: 'not-given',
          moment: 'first-access',
          language: 'es',
        },
        value: 1,
      }),
    ]);
  });

  it('should take the research consent and the commercial licence consent an adult ticks', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({ research: true, commercialLicence: true }),
    });

    // Assert
    expect(await response.json()).toMatchObject({
      research: {
        given: ['research', 'commercial-licence'],
        answered: true,
        reminderDue: false,
      },
    });
  });

  it('should withdraw from the settings what was given', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/research-consent', {
      body: answer({ research: true, commercialLicence: true }),
    });
    await recorded.pointsOf('thelever.dataset_consents');

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({
        research: true,
        moment: 'settings',
        shownAsGiven: ['research', 'commercial-licence'],
      }),
    });

    // Assert
    expect(await response.json()).toMatchObject({ research: { given: ['research'] } });
    expect(await recorded.pointsOf('thelever.dataset_consents')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attributes: {
            consent: 'commercial-licence',
            outcome: 'withdrawn',
            moment: 'settings',
            language: 'es',
          },
        }),
      ]),
    );
  });

  it('should not take the commercial licence consent without the research consent', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({ commercialLicence: true }),
    });

    // Assert
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'licence-needs-research' });
  });

  it('should not take the commercial licence consent from a browser that sends Global Privacy Control', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const byHeader = await call(http, '/research-consent', {
      body: answer({ research: true, commercialLicence: true }),
      headers: { 'Sec-GPC': '1' },
    });
    const byThePage = await call(http, '/research-consent', {
      as: 'luis',
      body: answer({ research: true, commercialLicence: true, globalPrivacyControl: true }),
    });

    // Assert
    expect(await byHeader.json()).toMatchObject({ research: { given: ['research'] } });
    expect(await byThePage.json()).toMatchObject({ research: { given: ['research'] } });
  });

  it('should not take a consent in a version that is not the current one', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({
        research: true,
        shown: { ...DATASET_CONSENT_VERSIONS, research: DATASET_CONSENT_VERSIONS.research + 1 },
      }),
    });

    // Assert
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'not-current-version' });
  });

  it('should not ask who is under 18, nor take a consent from them', async () => {
    // Arrange: who is 17 plays in Spain, and is not an adult.
    const { http } = await server();
    await call(http, '/first-access', { as: 'teenager' });
    const seventeenYearsAgo = new Date().getUTCFullYear() - 17;
    const declared = await call(http, '/first-access/age', {
      as: 'teenager',
      body: { birthYear: seventeenYearsAgo, birthMonth: 1 },
    });
    const { pending, current } = (await declared.json()) as {
      pending: string[];
      current: Record<string, number>;
    };
    let status: unknown;
    for (const document of pending) {
      const accepted = await call(http, '/first-access/documents', {
        as: 'teenager',
        body: { document, version: current[document] },
      });
      status = await accepted.json();
    }

    // Act
    const response = await call(http, '/research-consent', {
      as: 'teenager',
      body: answer({ research: true }),
    });

    // Assert
    expect(status).toMatchObject({ step: 'done', underEighteen: true, research: null });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'research-only-for-adults' });
  });

  it('should be withdrawn also by who withdrew the game consent, who is asked for it again', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/research-consent', { body: answer({ research: true }) });
    await call(http, '/my-data/game-consent-withdrawal', { body: {} });

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({ moment: 'settings', shownAsGiven: ['research'] }),
    });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ step: 'documents', research: { given: [] } });
  });

  it('should take nothing from who has not said their age', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/first-access', { as: 'newcomer' });

    // Act
    const response = await call(http, '/research-consent', { as: 'newcomer', body: answer() });

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'research-only-for-adults' });
  });

  it('should refuse an answer the app could not have sent', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent', {
      body: answer({ moment: 'whenever' }),
    });

    // Assert
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'invalid-message' });
  });
});

describe('the research consent reminder', () => {
  it('should not be due again once the end of a game showed it', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/research-consent/reminder', { body: {} });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      research: { given: [], answered: false, reminderDue: false },
    });
  });
});
