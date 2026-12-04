/** The daily dilemma of that ambience, to vote it alone and see its result. */
export function dailyPath(ambience: 'classic' | 'spicy'): string {
  return `/daily/${ambience}`;
}

/** The screen to found a league, with that ambience chosen. */
export function newLeaguePath(ambience: 'classic' | 'spicy'): string {
  return `/leagues/new?ambience=${ambience}`;
}

/** The link of a league: the only key to it, as the link of a sent game. */
export function leaguePath(leagueId: string): string {
  return `/league/${encodeURIComponent(leagueId)}`;
}
