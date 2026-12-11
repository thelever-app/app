import type { Auth } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { firebaseAccount } from '../../src/identity/firebase-account.ts';

/** The Firebase SDK, as the test drives it. */
const firebase = vi.hoisted(() => ({
  sendSignInLinkToEmail: vi.fn(),
  isSignInWithEmailLink: vi.fn(),
  signInWithEmailLink: vi.fn(),
  getAdditionalUserInfo: vi.fn((credential: { isNewUser: boolean }) => credential),
  signOut: vi.fn(),
  signInAnonymously: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  sendSignInLinkToEmail: firebase.sendSignInLinkToEmail,
  isSignInWithEmailLink: firebase.isSignInWithEmailLink,
  signInWithEmailLink: firebase.signInWithEmailLink,
  getAdditionalUserInfo: firebase.getAdditionalUserInfo,
  signOut: firebase.signOut,
  signInAnonymously: firebase.signInAnonymously,
}));

interface TestUser {
  readonly isAnonymous: boolean;
  readonly email: string | null;
  getIdToken(): Promise<string>;
}

function user(token: string, email?: string): TestUser {
  return { isAnonymous: email === undefined, email: email ?? null, getIdToken: async () => token };
}

const LINK = 'https://thelever.test/app/sign-in/link?mode=signIn&oobCode=code';

/** Firebase Auth with the user the device has now, which signing in and out change. */
function authWith(current: TestUser | null) {
  return { currentUser: current } as { currentUser: TestUser | null };
}

function setUp(current: TestUser | null = user('device-token')) {
  const auth = authWith(current);
  const server = { mergeDevice: vi.fn(async () => {}), signOutOf: vi.fn(async () => {}) };
  const storage = new Map<string, string>();
  const forgetAccountData = vi.fn();
  const account = firebaseAccount({
    auth: async () => auth as unknown as Auth,
    server,
    storage: () => ({
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
      removeItem: (key) => void storage.delete(key),
    }),
    linkUrl: 'https://thelever.test/app/sign-in/link',
    language: () => 'ca',
    forgetAccountData,
  });
  return { auth, server, account, forgetAccountData };
}

/** Firebase signs the device in to the account of the email, which is new or not. */
function signingIn(auth: { currentUser: TestUser | null }, isNewUser: boolean) {
  return async () => {
    auth.currentUser = user('account-token', 'ana@example.com');
    return { isNewUser };
  };
}

function failingWith(code: string) {
  return Object.assign(new Error(code), { code });
}

describe('firebaseAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firebase.isSignInWithEmailLink.mockReturnValue(true);
  });

  it('should send the sign-in link to the email, back to the app, in its language, and remember the email', async () => {
    // Arrange
    const { auth, account } = setUp();

    // Act
    await account.sendLink('ana@example.com');

    // Assert
    expect(firebase.sendSignInLinkToEmail).toHaveBeenCalledWith(
      expect.anything(),
      'ana@example.com',
      { url: 'https://thelever.test/app/sign-in/link', handleCodeInApp: true },
    );
    expect(account.waitingEmail()).toBe('ana@example.com');
    expect((auth as { languageCode?: string }).languageCode).toBe('ca');
  });

  it('should have no email while the device is anonymous, and the email of its account after', async () => {
    // Arrange
    const { auth, account } = setUp();

    // Act
    const before = await account.email();
    auth.currentUser = user('account-token', 'ana@example.com');
    const after = await account.email();

    // Assert
    expect(before).toBeUndefined();
    expect(after).toBe('ana@example.com');
  });

  it.each([
    { isNewUser: true, kind: 'created' },
    { isNewUser: false, kind: 'signed-in' },
  ])(
    'should sign in to the account of the email ($kind), and pass it what the device had',
    async ({ isNewUser, kind }) => {
      // Arrange
      const { account, server, auth } = setUp();
      await account.sendLink('ana@example.com');
      firebase.signInWithEmailLink.mockImplementationOnce(signingIn(auth, isNewUser));

      // Act
      const outcome = await account.openLink(LINK);

      // Assert
      expect(outcome).toEqual({ kind, email: 'ana@example.com' });
      expect(firebase.signInWithEmailLink).toHaveBeenCalledWith(
        expect.anything(),
        'ana@example.com',
        LINK,
      );
      expect(server.mergeDevice).toHaveBeenCalledWith('device-token');
      expect(account.waitingEmail()).toBeUndefined();
    },
  );

  it('should pass nothing to the account when the device was signed in to another', async () => {
    // Arrange
    const { account, server, auth } = setUp(user('other-token', 'eva@example.com'));
    await account.sendLink('ana@example.com');
    firebase.signInWithEmailLink.mockImplementationOnce(signingIn(auth, false));

    // Act
    const outcome = await account.openLink(LINK);

    // Assert
    expect(outcome).toEqual({ kind: 'signed-in', email: 'ana@example.com' });
    expect(server.mergeDevice).not.toHaveBeenCalled();
  });

  it('should merge the device on the next opening when the server could not be reached', async () => {
    // Arrange
    const { account, server, auth } = setUp();
    await account.sendLink('ana@example.com');
    firebase.signInWithEmailLink.mockImplementationOnce(signingIn(auth, false));
    server.mergeDevice.mockRejectedValueOnce(new Error('offline'));
    await account.openLink(LINK).catch(() => undefined);

    // Act
    await account.finishSigningIn();

    // Assert
    expect(server.mergeDevice).toHaveBeenCalledTimes(2);
    expect(server.mergeDevice).toHaveBeenLastCalledWith('device-token');
    await account.finishSigningIn();
    expect(server.mergeDevice).toHaveBeenCalledTimes(2);
  });

  it('should ask for the email when the link is opened on a device that did not ask for it', async () => {
    // Arrange
    const { account, auth } = setUp();
    firebase.signInWithEmailLink.mockImplementationOnce(signingIn(auth, true));

    // Act
    const asked = await account.openLink(LINK);
    const confirmed = await account.openLink(LINK, 'ana@example.com');

    // Assert
    expect(asked).toEqual({ kind: 'email-needed' });
    expect(confirmed).toEqual({ kind: 'created', email: 'ana@example.com' });
  });

  it.each(['auth/expired-action-code', 'auth/invalid-action-code'])(
    'should tell a link Firebase turns down (%s) has expired, and keep the email to send another',
    async (code) => {
      // Arrange
      const { account } = setUp();
      await account.sendLink('ana@example.com');
      firebase.signInWithEmailLink.mockRejectedValueOnce(failingWith(code));

      // Act
      const outcome = await account.openLink(LINK);

      // Assert
      expect(outcome).toEqual({ kind: 'expired' });
      expect(account.waitingEmail()).toBe('ana@example.com');
    },
  );

  it('should tell an address that is not a sign-in link has expired', async () => {
    // Arrange
    const { account } = setUp();
    firebase.isSignInWithEmailLink.mockReturnValue(false);

    // Act & Assert
    expect(await account.openLink('https://thelever.test/app/sign-in/link')).toEqual({
      kind: 'expired',
    });
  });

  it('should sign out to a new anonymous identity that keeps what the account accepted', async () => {
    // Arrange
    const { account, server, auth, forgetAccountData } = setUp(
      user('account-token', 'ana@example.com'),
    );
    firebase.signOut.mockImplementationOnce(async () => {
      auth.currentUser = null;
    });
    firebase.signInAnonymously.mockImplementationOnce(async () => {
      auth.currentUser = user('new-device-token');
      return { user: auth.currentUser };
    });

    // Act
    await account.signOut();

    // Assert
    expect(server.signOutOf).toHaveBeenCalledWith('account-token');
    expect(forgetAccountData).toHaveBeenCalledOnce();
    expect(await account.email()).toBeUndefined();
  });
});
