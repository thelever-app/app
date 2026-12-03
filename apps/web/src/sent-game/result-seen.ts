const SEEN_KEY = 'thelever.sentGameSeen.';

/** Whether the device already went through the result of the sent game to its end. */
export function resultSeen(sentGameId: string): boolean {
  try {
    return localStorage.getItem(`${SEEN_KEY}${sentGameId}`) !== null;
  } catch {
    return false;
  }
}

/**
 * The device went through the result: next time, it opens at the end, and the game leaves the home.
 */
export function rememberResultSeen(sentGameId: string): void {
  try {
    localStorage.setItem(`${SEEN_KEY}${sentGameId}`, '1');
  } catch {
    // A browser that keeps nothing shows the result from its start every time.
  }
}
