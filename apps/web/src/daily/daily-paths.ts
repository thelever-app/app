/** The daily dilemma of that ambience, to vote it alone and see its result. */
export function dailyPath(ambience: 'classic' | 'spicy'): string {
  return `/daily/${ambience}`;
}

/** The screen to found a league, with that ambience chosen. */
export function newLeaguePath(ambience: 'classic' | 'spicy'): string {
  return `/leagues/new?ambience=${ambience}`;
}

/**
 * The link of a league: the only key to it, as the link of a sent game. From the home, with the
 * daily dilemma of the league to open.
 */
export function leaguePath(leagueId: string, dilemma?: 'classic' | 'spicy'): string {
  const path = `/league/${encodeURIComponent(leagueId)}`;
  return dilemma ? `${path}?dilemma=${dilemma}` : path;
}

/** The world ranking of the week, on the daily dilemma of that ambience. */
export function worldRankingPath(ambience: 'classic' | 'spicy'): string {
  return `/world-ranking?ambience=${ambience}`;
}
