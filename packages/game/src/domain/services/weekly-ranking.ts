import { rankByPoints, type RankedPlayer } from './rank-by-points.ts';

/**
 * The weekly ranking of a league (glossary, «Clasificación semanal»): the points each member in
 * the league got in the closed days of the week, the most first, 0 for whoever got none. Whoever
 * leads with some points is the Mentalist of the week, all of them on a tie. The days are those of
 * one week; whoever is no longer in the league does not appear.
 */
export function weeklyRanking({
  memberIds,
  days,
}: {
  /** The members in the league, in the order they joined, which breaks ties. */
  readonly memberIds: readonly string[];
  readonly days: readonly { readonly day: string; readonly points: ReadonlyMap<string, number> }[];
}): RankedPlayer[] {
  return rankByPoints(
    memberIds.map((playerId) => ({
      playerId,
      points: days.reduce((total, { points }) => total + (points.get(playerId) ?? 0), 0),
    })),
  );
}
