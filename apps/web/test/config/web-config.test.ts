import { describe, expect, it } from 'vitest';
import { loadWebConfig } from '../../src/config/web-config.ts';

/** A fetch that answers every request with that body and status. */
function answering(body: unknown, status = 200): typeof fetch {
  return async () => new Response(JSON.stringify(body), { status });
}

const FIREBASE = {
  apiKey: 'test-api-key',
  authDomain: 'thelever-app-dev.firebaseapp.com',
  projectId: 'thelever-app-dev',
  appId: 'test-app-id',
};

const CONFIG = {
  realtimeUrl: 'wss://realtime.thelever.app',
  firebase: FIREBASE,
  donationUrl: 'https://ko-fi.test/thelever',
};

describe('loadWebConfig', () => {
  it('should read the room server, the Firebase project and the donation page of this environment', async () => {
    // Act
    const config = await loadWebConfig(answering(CONFIG));

    // Assert
    expect(config).toEqual(CONFIG);
  });

  it('should read the Auth emulator of local development when there is one', async () => {
    // Act
    const config = await loadWebConfig(
      answering({ ...CONFIG, authEmulatorUrl: 'http://127.0.0.1:9099' }),
    );

    // Assert
    expect(config.authEmulatorUrl).toBe('http://127.0.0.1:9099');
  });

  it('should read the App Check key of the environment when there is one', async () => {
    // Act
    const config = await loadWebConfig(answering({ ...CONFIG, appCheckSiteKey: 'test-site-key' }));

    // Assert
    expect(config.appCheckSiteKey).toBe('test-site-key');
  });

  it('should read the ad unit of the banners of the catalog when there is one', async () => {
    // Act
    const config = await loadWebConfig(answering({ ...CONFIG, catalogAdSlot: '1234567890' }));

    // Assert
    expect(config.catalogAdSlot).toBe('1234567890');
  });

  it.each([
    ['a missing file', answering({}, 404)],
    ['an ad unit that is not one', answering({ ...CONFIG, catalogAdSlot: 'slot' })],
    ['an empty App Check key', answering({ ...CONFIG, appCheckSiteKey: '' })],
    ['a config without the URL', answering({ firebase: FIREBASE })],
    [
      'a URL that is not a WebSocket one',
      answering({ ...CONFIG, realtimeUrl: 'https://realtime.thelever.app' }),
    ],
    ['a URL that is not a URL', answering({ ...CONFIG, realtimeUrl: 'realtime' })],
    ['a config without Firebase', answering({ realtimeUrl: CONFIG.realtimeUrl })],
    [
      'a Firebase project without its id',
      answering({ ...CONFIG, firebase: { ...FIREBASE, projectId: '' } }),
    ],
    ['an emulator that is not a URL', answering({ ...CONFIG, authEmulatorUrl: 'localhost' })],
    ['a config without the donation page', answering({ ...CONFIG, donationUrl: undefined })],
    [
      'a donation page that is not https',
      answering({ ...CONFIG, donationUrl: 'http://ko-fi.test/thelever' }),
    ],
  ])('should reject %s', async (_case, fetchConfig) => {
    // Act & Assert
    await expect(loadWebConfig(fetchConfig)).rejects.toThrow();
  });
});
