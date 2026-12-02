/** The page Chrome says the web was opened from, when the app of Google Play opens it. */
const PLAY_APP_REFERRER = 'android-app://app.thelever';

/**
 * Where the tab keeps that the app of Google Play opened it. Not the storage of the device: the
 * app shares it with Chrome, and the browser would take itself for the app.
 */
const KEY = 'thelever.playApp';

/** The storage of the tab, read when it is needed: a browser that blocks it throws on reading it. */
type TabStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

const tabStorage: TabStorage = () => sessionStorage;

/**
 * Whether the web runs inside the app of Google Play, which shows no donations. Chrome says so
 * only on the first page it opens, so the tab remembers it for the rest; where it keeps nothing,
 * the web takes itself for the browser.
 */
export function inPlayApp(
  referrer: string = document.referrer,
  storage: TabStorage = tabStorage,
): boolean {
  try {
    if (referrer.startsWith(PLAY_APP_REFERRER)) storage().setItem(KEY, 'true');
    return storage().getItem(KEY) === 'true';
  } catch {
    return false;
  }
}
