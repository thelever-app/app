import type { PlayerIdentity } from './anonymous-player.ts';

/** The player signed in when first needed, and who signed in, for more than the token. */
export interface LazyPlayer<P extends PlayerIdentity> extends PlayerIdentity {
  signedIn(): Promise<P>;
}

/**
 * The player, signed in the first time a call needs their token, not when the app starts: the
 * start screen and the simulated room need nobody signed in. A sign-in that fails is tried again
 * on the next call.
 */
export function lazyPlayer<P extends PlayerIdentity>(signIn: () => Promise<P>): LazyPlayer<P> {
  let player: Promise<P> | undefined;
  const signedIn = () => {
    player ??= signIn().catch((error: unknown) => {
      player = undefined;
      throw error;
    });
    return player;
  };
  return {
    signedIn,
    getToken: async (forceRefresh) => (await signedIn()).getToken(forceRefresh),
    getAppCheckToken: async (forceRefresh) => (await signedIn()).getAppCheckToken(forceRefresh),
  };
}
