/** Where a game is sent from: the three steps to set it up, on one address. */
export const SEND_PATH = '/send';

/** The address of a sent game: its link, the only key to it. */
export function sentGamePath(sentGameId: string): string {
  return `/sent/${encodeURIComponent(sentGameId)}`;
}

/** The link of a sent game the group opens, on the domain the app runs on. */
export function sentGameLink(sentGameId: string, origin = window.location.origin): string {
  return `${origin}${sentGamePath(sentGameId)}`;
}
