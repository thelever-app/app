import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WebConfig } from '../../src/config/web-config.ts';
import { signInAnonymousPlayer } from '../../src/identity/anonymous-player.ts';

/** The Firebase SDK, as the test drives it: a browser that may already keep a session. */
const firebase = vi.hoisted(() => ({
  keptUser: undefined as { getIdToken: (forceRefresh?: boolean) => Promise<string> } | undefined,
  newUser: {
    getIdToken: async (forceRefresh?: boolean) =>
      forceRefresh ? 'fresh-token-of-new-user' : 'token-of-new-user',
  },
  signInAnonymously: vi.fn(),
  connectAuthEmulator: vi.fn(),
  initializeApp: vi.fn(),
  initializeAppCheck: vi.fn(() => ({ type: 'test-app-check' })),
  getAppCheckToken: vi.fn(async (_appCheck: unknown, forceRefresh?: boolean) => ({
    token: forceRefresh ? 'fresh-app-check-token' : 'app-check-token',
  })),
  ReCaptchaEnterpriseProvider: vi.fn(),
}));

vi.mock('firebase/app', () => ({ initializeApp: firebase.initializeApp }));
vi.mock('firebase/app-check', () => ({
  initializeAppCheck: firebase.initializeAppCheck,
  getToken: firebase.getAppCheckToken,
  ReCaptchaEnterpriseProvider: firebase.ReCaptchaEnterpriseProvider,
}));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({
    get currentUser() {
      return firebase.keptUser;
    },
    authStateReady: async () => {},
  }),
  connectAuthEmulator: firebase.connectAuthEmulator,
  signInAnonymously: firebase.signInAnonymously,
}));

const CONFIG: WebConfig = {
  realtimeUrl: 'wss://realtime.test',
  donationUrl: 'https://ko-fi.test/thelever',
  firebase: {
    apiKey: 'test-api-key',
    authDomain: 'test.firebaseapp.com',
    projectId: 'test-project',
    appId: 'test-app-id',
  },
};

describe('signInAnonymousPlayer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firebase.keptUser = undefined;
    firebase.signInAnonymously.mockResolvedValue({ user: firebase.newUser });
  });

  it('should sign in anonymously when the browser keeps no session', async () => {
    // Act
    const player = await signInAnonymousPlayer(CONFIG);

    // Assert
    expect(firebase.initializeApp).toHaveBeenCalledWith(CONFIG.firebase);
    expect(firebase.signInAnonymously).toHaveBeenCalledOnce();
    expect(await player.getToken(false)).toBe('token-of-new-user');
  });

  it('should give the token of whoever is signed in now, after the device signs in to an account', async () => {
    // Arrange
    const player = await signInAnonymousPlayer(CONFIG);

    // Act
    firebase.keptUser = { getIdToken: async () => 'token-of-the-account' };

    // Assert
    expect(await player.getToken(false)).toBe('token-of-the-account');
  });

  it('should ask Firebase for a new token when asked to refresh it', async () => {
    // Arrange
    const player = await signInAnonymousPlayer(CONFIG);

    // Act
    const token = await player.getToken(true);

    // Assert
    expect(token).toBe('fresh-token-of-new-user');
  });

  it('should keep the session the browser already had, so the player stays the same', async () => {
    // Arrange
    firebase.keptUser = { getIdToken: async () => 'token-of-kept-user' };

    // Act
    const player = await signInAnonymousPlayer(CONFIG);

    // Assert
    expect(firebase.signInAnonymously).not.toHaveBeenCalled();
    expect(await player.getToken(false)).toBe('token-of-kept-user');
  });

  it('should sign in against the Auth emulator only when the config names one', async () => {
    // Act
    await signInAnonymousPlayer(CONFIG);
    await signInAnonymousPlayer({ ...CONFIG, authEmulatorUrl: 'http://127.0.0.1:9099' });

    // Assert
    expect(firebase.connectAuthEmulator).toHaveBeenCalledOnce();
    expect(firebase.connectAuthEmulator).toHaveBeenCalledWith(
      expect.anything(),
      'http://127.0.0.1:9099',
      expect.anything(),
    );
  });

  it('should prove with App Check that it is the app, when the environment has a key', async () => {
    // Act
    const player = await signInAnonymousPlayer({ ...CONFIG, appCheckSiteKey: 'test-site-key' });

    // Assert
    expect(firebase.ReCaptchaEnterpriseProvider).toHaveBeenCalledWith('test-site-key');
    expect(firebase.initializeAppCheck).toHaveBeenCalledWith(
      firebase.initializeApp.mock.results[0]?.value,
      {
        provider: expect.any(firebase.ReCaptchaEnterpriseProvider),
        // The room server only reads it on connect: renewing it in the background spends assessments.
        isTokenAutoRefreshEnabled: false,
      },
    );
    expect(await player.getAppCheckToken(false)).toBe('app-check-token');
    expect(await player.getAppCheckToken(true)).toBe('fresh-app-check-token');
  });

  it('should have no App Check token where the environment has no key, as locally', async () => {
    // Act
    const player = await signInAnonymousPlayer(CONFIG);

    // Assert
    expect(firebase.initializeAppCheck).not.toHaveBeenCalled();
    expect(await player.getAppCheckToken(false)).toBeUndefined();
  });

  it('should have no App Check token when reCAPTCHA fails, so the server says why', async () => {
    // Arrange
    firebase.getAppCheckToken.mockRejectedValueOnce(new Error('appCheck/throttled'));
    const player = await signInAnonymousPlayer({ ...CONFIG, appCheckSiteKey: 'test-site-key' });

    // Act
    const token = await player.getAppCheckToken(false);

    // Assert
    expect(token).toBeUndefined();
  });
});
