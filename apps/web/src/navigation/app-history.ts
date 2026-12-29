import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { HOME_PATH } from '../home-path.ts';

/** Where the tab keeps the address of each entry of its history, by its place in it. */
const PATHS_KEY = 'thelever.historyPaths';

/** The entry of the history as the router keeps it: its place in it, from 0. */
interface RouterEntry {
  readonly idx?: unknown;
}

function placeOf(state: unknown): number | undefined {
  const idx = (state as RouterEntry | null)?.idx;
  return typeof idx === 'number' ? idx : undefined;
}

function pathsOf(storage: Storage): Record<number, string> {
  try {
    return JSON.parse(storage.getItem(PATHS_KEY) ?? '{}') as Record<number, string>;
  } catch {
    return {};
  }
}

function rememberPath(storage: Storage, place: number, path: string): void {
  try {
    storage.setItem(PATHS_KEY, JSON.stringify({ ...pathsOf(storage), [place]: path }));
  } catch {
    // A browser that keeps nothing goes to the home forward instead of back.
  }
}

/**
 * A link that opens the app on a page that is not its home, as a sent game from a chat or a room
 * from its QR, leaves the home under it: going back from it leads to the home, not out of the app.
 * Only on the first page of the tab: a reload keeps the history it had. Before the router starts.
 */
export function homeUnderTheLink(
  history: History = window.history,
  location: Location = window.location,
  storage: Storage = window.sessionStorage,
): void {
  if (placeOf(history.state) !== undefined || location.pathname === HOME_PATH) return;
  const link = `${location.pathname}${location.search}${location.hash}`;
  history.replaceState({ usr: null, key: 'home', idx: 0 }, '', HOME_PATH);
  history.pushState({ usr: null, key: 'link', idx: 1 }, '', link);
  rememberPath(storage, 0, HOME_PATH);
}

/** Keeps the address of each entry of the history, for going back to the home. Inside the router. */
export function useRememberedHistory(): void {
  const { pathname, key } = useLocation();
  // On every entry, also one that only changes its search: its place may hold an older path.
  useEffect(() => {
    const place = placeOf(window.history.state);
    if (place !== undefined) rememberPath(window.sessionStorage, place, pathname);
  }, [pathname, key]);
}

/**
 * To that address, wherever the app opened: back in the history when the entry before this one is
 * it, so it keeps what it showed; else, it takes the place of this entry.
 */
export function useGoBackTo(path: string): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    const place = placeOf(window.history.state) ?? 0;
    if (place > 0 && pathsOf(window.sessionStorage)[place - 1] === path) void navigate(-1);
    else void navigate(path, { replace: true });
  }, [navigate, path]);
}

/**
 * Back to the home: back in the history to its last entry, if there is one before this; else, the
 * home takes the place of this entry. Never forward over a game, so going back from the home does
 * not return to what was just closed.
 */
export function useGoHome(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    const place = placeOf(window.history.state) ?? 0;
    const paths = pathsOf(window.sessionStorage);
    for (let earlier = place - 1; earlier >= 0; earlier -= 1) {
      if (paths[earlier] === HOME_PATH) {
        void navigate(earlier - place);
        return;
      }
    }
    void navigate(HOME_PATH, { replace: true });
  }, [navigate]);
}

/**
 * Back to the screen before, as the system back does, so it keeps what it showed; to that address
 * instead, in place of this entry, when the app opened on this one.
 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    const place = placeOf(window.history.state) ?? 0;
    const paths = pathsOf(window.sessionStorage);
    if (place > 0 && paths[place - 1] !== undefined) void navigate(-1);
    else void navigate(fallback, { replace: true });
  }, [navigate, fallback]);
}
