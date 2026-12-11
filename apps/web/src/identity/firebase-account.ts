import type { LanguageDto, SendSignInLinkRequestDto } from '@thelever-app/protocol';
import {
  type Auth,
  getAdditionalUserInfo,
  isSignInWithEmailLink,
  signInAnonymously,
  signInWithEmailLink,
  signOut,
} from 'firebase/auth';

/** What opening a sign-in link did. */
export type SignInOutcome =
  /** The email was new: the device signed in to its new account and passed it what it had. */
  | { readonly kind: 'created'; readonly email: string }
  /** The email had an account: the device signed in to it and passed it what it had. */
  | { readonly kind: 'signed-in'; readonly email: string }
  /** The link is used, too old or not one: another has to be sent. */
  | { readonly kind: 'expired' }
  /** The device did not ask for the link: it needs the email to open it. */
  | { readonly kind: 'email-needed' };

/** The account of the device: signing in with a link sent to the email, and signing out. */
export interface AccountSession {
  /** The email of the account the device is signed in to; none while it is anonymous. */
  email(): Promise<string | undefined>;
  /** Has the sign-in link sent to the email; the device remembers it asked with it. */
  sendLink(email: string): Promise<void>;
  /** The email the device asked a link with and has not opened yet. */
  waitingEmail(): string | undefined;
  /** Opens the link, with the email when the device that asked for it was another. */
  openLink(link: string, email?: string): Promise<SignInOutcome>;
  /** Passes to the account what the device had, if signing in to it could not. */
  finishSigningIn(): Promise<void>;
  /**
   * The device goes on as a new anonymous identity, which keeps what the account accepted. If the
   * room server cannot be told now, the device is signed out all the same and tells it later.
   */
  signOut(): Promise<void>;
  /** Gives the new identity what the account it signed out of accepted, if signing out could not. */
  finishSigningOut(): Promise<void>;
}

/** The calls to the room server about the account of the device. */
export interface AccountServer {
  /** The room server sends the email the link to sign in, which opens the app at the address. */
  sendSignInLink(request: SendSignInLinkRequestDto): Promise<void>;
  /** Called as the account: the device it signed in from passes it what it had. */
  mergeDevice(deviceToken: string): Promise<void>;
  /** Called as the new anonymous identity: it goes on with what the account accepted. */
  signOutOf(accountToken: string): Promise<void>;
}

export interface FirebaseAccountOptions {
  readonly auth: () => Promise<Auth>;
  readonly server: AccountServer;
  readonly storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  /** The address of the app that opens the link. */
  readonly linkUrl: string;
  /** The language of the app now, which the email with the link is written in. */
  readonly language: () => LanguageDto;
  /** Forgets on the device what is the account's, once it signed out. */
  readonly forgetAccountData: () => void;
}

/** The email the device asked a link with. */
const WAITING_EMAIL_KEY = 'thelever.signInEmail';
/** The token of the anonymous device that signed in to an account, until the account has its data. */
const PENDING_MERGE_KEY = 'thelever.pendingMerge';
/** The token of the account the device signed out of, until its new identity has what it accepted. */
const PENDING_SIGN_OUT_KEY = 'thelever.pendingSignOut';

const EXPIRED_CODES = new Set(['auth/expired-action-code', 'auth/invalid-action-code']);
/** The room server will never take the token kept: too old, or no longer of what it was. */
const SPENT_TOKEN_CODES = new Set(['invalid-token', 'account-required', 'anonymous-required']);

function codeOf(error: unknown): unknown {
  return (error as { code?: unknown } | null)?.code;
}

/**
 * The account with Firebase Auth and its email links. The device that opens the link signs in to
 * the account of the email, new or not, and the room server passes it what the anonymous device
 * had.
 */
export function firebaseAccount({
  auth: authOf,
  server,
  storage,
  linkUrl,
  language,
  forgetAccountData,
}: FirebaseAccountOptions): AccountSession {
  const read = (key: string) => {
    try {
      return storage().getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  };
  const write = (key: string, value: string | undefined) => {
    try {
      if (value === undefined) storage().removeItem(key);
      else storage().setItem(key, value);
    } catch {
      // A browser that keeps nothing asks for the email when the link opens.
    }
  };

  /**
   * Calls the room server with the token kept under the key, until it answers; a token it will
   * never take is dropped, and what was left to do with it stays undone.
   */
  async function settle(key: string, call: (token: string) => Promise<void>): Promise<void> {
    const token = read(key);
    if (token === undefined) return;
    try {
      await call(token);
    } catch (error) {
      const code = codeOf(error);
      if (typeof code !== 'string' || !SPENT_TOKEN_CODES.has(code)) throw error;
    }
    write(key, undefined);
  }

  const finishSigningIn = () => settle(PENDING_MERGE_KEY, (token) => server.mergeDevice(token));
  const finishSigningOut = () => settle(PENDING_SIGN_OUT_KEY, (token) => server.signOutOf(token));

  return {
    email: async () => {
      const { currentUser } = await authOf();
      return currentUser && !currentUser.isAnonymous ? (currentUser.email ?? undefined) : undefined;
    },
    sendLink: async (email) => {
      await server.sendSignInLink({ email, language: language(), linkUrl });
      write(WAITING_EMAIL_KEY, email);
    },
    waitingEmail: () => read(WAITING_EMAIL_KEY),
    openLink: async (link, confirmed) => {
      const auth = await authOf();
      if (!isSignInWithEmailLink(auth, link)) return { kind: 'expired' };
      const email = confirmed ?? read(WAITING_EMAIL_KEY);
      if (email === undefined) return { kind: 'email-needed' };
      const device = auth.currentUser;
      // Before signing in: then the device is no longer signed in to say it was itself.
      const deviceToken = device?.isAnonymous ? await device.getIdToken() : undefined;
      let credential: Awaited<ReturnType<typeof signInWithEmailLink>>;
      try {
        credential = await signInWithEmailLink(auth, email, link);
      } catch (error) {
        const code = codeOf(error);
        if (typeof code === 'string' && EXPIRED_CODES.has(code)) return { kind: 'expired' };
        throw error;
      }
      write(WAITING_EMAIL_KEY, undefined);
      // What the device showed of another account is not of this one.
      if (device && !device.isAnonymous && device.uid !== credential.user.uid) forgetAccountData();
      if (deviceToken !== undefined) {
        write(PENDING_MERGE_KEY, deviceToken);
        // Signed in all the same: the app tries again on opening.
        await finishSigningIn().catch(() => undefined);
      }
      const isNewUser = getAdditionalUserInfo(credential)?.isNewUser ?? false;
      return { kind: isNewUser ? 'created' : 'signed-in', email };
    },
    finishSigningIn,
    signOut: async () => {
      const auth = await authOf();
      const account = auth.currentUser;
      if (account && !account.isAnonymous) {
        write(PENDING_SIGN_OUT_KEY, await account.getIdToken());
        await signOut(auth);
      }
      // Again if a sign-out before could not make the new identity.
      if (!auth.currentUser) {
        await signInAnonymously(auth);
        // The device is no longer the account's, whatever the server answers.
        forgetAccountData();
      }
      await finishSigningOut().catch(() => undefined);
    },
    finishSigningOut,
  };
}
