import { afterEach, describe, expect, it } from 'vitest';
import { FakeIdentityProvider } from '../support/fake-identity-provider.ts';
import { SentSignInLinkEmails } from '../support/fake-sign-in-links.ts';
import { accountTokenOf, tokenOf } from '../support/fake-token-verifier.ts';
import { startRoomServer, WEB_ORIGIN } from '../support/room-server.ts';

const servers: Awaited<ReturnType<typeof startRoomServer>>[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) await server.stop();
});

async function server(identityProvider = new FakeIdentityProvider()) {
  const started = await startRoomServer({ identityProvider });
  servers.push(started);
  return started;
}

/** A call with that token, with a body if it posts. */
async function call(http: string, path: string, token: string, body?: object) {
  return fetch(`${http}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body && { body: JSON.stringify(body) }),
  });
}

async function myData(http: string, token: string) {
  return (await (await call(http, '/my-data', token)).json()) as {
    requestCode: string;
    objectsToAnalytics: boolean;
  };
}

describe('POST /account/merge', () => {
  it('should pass to the account what the device had, and delete the identity of the device', async () => {
    // Arrange
    const identityProvider = new FakeIdentityProvider();
    const { http } = await server(identityProvider);
    await call(http, '/my-data/analytics-objection', tokenOf('pedro'), { objects: true });

    // Act
    const response = await call(http, '/account/merge', accountTokenOf('ana'), {
      deviceToken: tokenOf('pedro'),
    });

    // Assert
    expect(response.status).toBe(204);
    expect((await myData(http, accountTokenOf('ana'))).objectsToAnalytics).toBe(true);
    expect(identityProvider.erased).toEqual(['pedro']);
  });

  it('should refuse a call that does not come from an account', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/account/merge', tokenOf('ana'), {
      deviceToken: tokenOf('pedro'),
    });

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'account-required' });
  });

  it('should refuse to merge another account', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/account/merge', accountTokenOf('ana'), {
      deviceToken: accountTokenOf('pedro'),
    });

    // Assert
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'anonymous-required' });
  });

  it('should refuse a device token that is not valid', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/account/merge', accountTokenOf('ana'), {
      deviceToken: 'forged',
    });

    // Assert
    expect(response.status).toBe(401);
  });
});

describe('POST /account/sign-out', () => {
  it('should let the new identity of the device go on with the first access of the account', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/account/sign-out', tokenOf('new-device'), {
      accountToken: accountTokenOf('ana'),
    });

    // Assert
    expect(response.status).toBe(204);
    const opened = (await (await call(http, '/first-access', tokenOf('new-device'))).json()) as {
      step: string;
    };
    expect(opened.step).toBe('done');
    const [account, device] = await Promise.all([
      myData(http, accountTokenOf('ana')),
      myData(http, tokenOf('new-device')),
    ]);
    expect(device.requestCode).not.toBe(account.requestCode);
  });

  it('should keep on the device the objection of the account', async () => {
    // Arrange
    const { http } = await server();
    await call(http, '/my-data/analytics-objection', accountTokenOf('ana'), { objects: true });

    // Act
    await call(http, '/account/sign-out', tokenOf('new-device'), {
      accountToken: accountTokenOf('ana'),
    });

    // Assert
    expect((await myData(http, tokenOf('new-device'))).objectsToAnalytics).toBe(true);
  });

  it('should refuse an account token that is not an account, or a device that is one', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const notAnAccount = await call(http, '/account/sign-out', tokenOf('new-device'), {
      accountToken: tokenOf('ana'),
    });
    const anAccount = await call(http, '/account/sign-out', accountTokenOf('luis'), {
      accountToken: accountTokenOf('ana'),
    });

    // Assert
    expect(await notAnAccount.json()).toEqual({ code: 'account-required' });
    expect(await anAccount.json()).toEqual({ code: 'anonymous-required' });
  });
});

describe('POST /account/sign-in-link', () => {
  const request = {
    email: 'test@example.com',
    language: 'ca',
    linkUrl: `${WEB_ORIGIN}/sign-in/link`,
  };

  it('should send the email the link to sign in, in the language of the app', async () => {
    // Arrange
    const signInLinkEmails = new SentSignInLinkEmails();
    const started = await startRoomServer({ signInLinkEmails });
    servers.push(started);

    // Act
    const response = await call(started.http, '/account/sign-in-link', tokenOf('ana'), request);

    // Assert
    expect(response.status).toBe(204);
    expect(signInLinkEmails.sent).toEqual([
      {
        to: 'test@example.com',
        link: `${WEB_ORIGIN}/sign-in/link?for=test%40example.com`,
        language: 'ca',
      },
    ]);
  });

  it.each([
    ['outside the web of the app', 'https://elsewhere.test/sign-in/link'],
    ['on another page of the web', `${WEB_ORIGIN}/dilemmas`],
    ['with more than the page of the link', `${WEB_ORIGIN}/sign-in/link?next=/dilemmas`],
  ])('should refuse a link that opens %s', async (_case, linkUrl) => {
    // Arrange
    const signInLinkEmails = new SentSignInLinkEmails();
    const started = await startRoomServer({ signInLinkEmails });
    servers.push(started);

    // Act
    const response = await call(started.http, '/account/sign-in-link', tokenOf('ana'), {
      ...request,
      linkUrl,
    });

    // Assert
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'invalid-message' });
    expect(signInLinkEmails.sent).toEqual([]);
  });

  it('should send at most three links a minute to each device', async () => {
    // Arrange
    const signInLinkEmails = new SentSignInLinkEmails();
    const started = await startRoomServer({ signInLinkEmails });
    servers.push(started);
    for (let sent = 0; sent < 3; sent += 1) {
      await call(started.http, '/account/sign-in-link', tokenOf('ana'), request);
    }

    // Act
    const response = await call(started.http, '/account/sign-in-link', tokenOf('ana'), request);

    // Assert
    expect(response.status).toBe(429);
    expect(signInLinkEmails.sent).toHaveLength(3);
  });
});
