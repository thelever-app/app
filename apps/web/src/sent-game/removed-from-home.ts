const REMOVED_KEY = 'thelever.sentGameRemoved.';

/** Whether the player removed the sent game from the home of this device. */
export function removedFromHome(sentGameId: string): boolean {
  try {
    return localStorage.getItem(`${REMOVED_KEY}${sentGameId}`) !== null;
  } catch {
    return false;
  }
}

/** The player removes the sent game from the home of this device, for good: its link still opens it. */
export function removeFromHome(sentGameId: string): void {
  try {
    localStorage.setItem(`${REMOVED_KEY}${sentGameId}`, '1');
  } catch {
    // A browser that keeps nothing shows the game again the next time.
  }
}
