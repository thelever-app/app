import { SIGN_IN_LINK_PATH } from '@thelever-app/protocol';
import { HOME_PATH } from '../home-path.ts';

/** «Entra o crea tu cuenta»: the email the link is sent to, and the wait for it. */
export const SIGN_IN_PATH = '/sign-in';

/** Where the link of the email opens the app, the only page the room server sends it to. */
export { SIGN_IN_LINK_PATH };

/** The games the device keeps, the latest first, and each of them. */
export const HISTORY_PATH = '/history';

export function historyEntryPath(gameId: string): string {
  return `${HISTORY_PATH}/${encodeURIComponent(gameId)}`;
}

/** Whether the address is one of signing in, which opens before the age is declared. */
export function isSignInPath(pathname: string): boolean {
  return pathname === SIGN_IN_PATH || pathname.startsWith(`${SIGN_IN_PATH}/`);
}

/** Where the player was before signing in, which the link opens in another page. */
const RETURN_KEY = 'thelever.signInReturn';

type DeviceStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

const deviceStorage: DeviceStorage = () => localStorage;

/** Remembers where to go back once signed in; out of the app, nowhere. */
export function rememberSignInReturn(path: string, storage: DeviceStorage = deviceStorage): void {
  try {
    storage().setItem(RETURN_KEY, path);
  } catch {
    // A browser that keeps nothing goes back to the start.
  }
}

/** Where to go back once signed in: where the player opened it from, else the start. */
export function signInReturn(storage: DeviceStorage = deviceStorage): string {
  try {
    const path = storage().getItem(RETURN_KEY);
    // Only an address of the app: never one that leaves it, nor the sign-in itself.
    return path?.startsWith('/') && !path.startsWith('//') && !isSignInPath(path)
      ? path
      : HOME_PATH;
  } catch {
    return HOME_PATH;
  }
}
