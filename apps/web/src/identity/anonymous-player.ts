import { initializeApp } from 'firebase/app';
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { type Auth, connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import type { WebConfig } from '../config/web-config.ts';

/** Who uses the screen, as the room server will check it. */
export interface PlayerIdentity {
  /** A token the server accepts: Firebase renews it when it is about to expire, or at once with `forceRefresh`. */
  getToken(forceRefresh: boolean): Promise<string>;
  /**
   * The App Check token of the device, the proof that the call comes from the app, or none where
   * the environment does not ask for it; with `forceRefresh`, a new one.
   */
  getAppCheckToken(forceRefresh: boolean): Promise<string | undefined>;
}

/** The player as Firebase Auth signed them in, whose Auth the account signs in and out with. */
export interface FirebasePlayer extends PlayerIdentity {
  readonly auth: Auth;
}

/**
 * Signs the player in with Firebase Auth, anonymously. The browser keeps the session, so after a
 * reload the player keeps the same identity and gets their player in the room back. The token is
 * always of whoever is signed in now: the anonymous user, or the account the device signed in to.
 */
export async function signInAnonymousPlayer({
  firebase,
  authEmulatorUrl,
  appCheckSiteKey,
}: WebConfig): Promise<FirebasePlayer> {
  const app = initializeApp(firebase);
  // Before Auth, so signing in also proves that the request comes from the app.
  const appCheck =
    appCheckSiteKey === undefined
      ? undefined
      : initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
          // The room server only reads it on connect: renewing it in the background spends assessments.
          isTokenAutoRefreshEnabled: false,
        });
  const auth = getAuth(app);
  if (authEmulatorUrl) connectAuthEmulator(auth, authEmulatorUrl, { disableWarnings: true });

  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  return {
    auth,
    getToken: (forceRefresh) => (auth.currentUser ?? user).getIdToken(forceRefresh),
    getAppCheckToken: async (forceRefresh) => {
      if (!appCheck) return undefined;
      // A blocked or throttled reCAPTCHA: without a token the server turns the player down and
      // says why, instead of the connection trying again and again.
      return getToken(appCheck, forceRefresh).then(
        ({ token }) => token,
        () => undefined,
      );
    },
  };
}
