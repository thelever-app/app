import type { League } from '../../domain/entities/league.ts';
import { LeagueDay } from '../../domain/entities/league-day.ts';
import { LeagueNotFoundError } from '../../domain/errors/league-not-found.error.ts';
import type { RankedPlayer } from '../../domain/services/rank-by-points.ts';
import { weeklyRanking } from '../../domain/services/weekly-ranking.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';

/** The league, or LeagueNotFoundError. */
export async function leagueOf(leagues: LeagueRepository, leagueId: string): Promise<League> {
  const league = await leagues.findById(leagueId);
  if (!league) throw new LeagueNotFoundError(leagueId);
  return league;
}

/**
 * That day of the league: the one kept, or a new one with the daily dilemma of its ambience if the
 * curation team scheduled one; null if not.
 */
export async function dayOfLeague(
  league: League,
  day: string,
  days: LeagueDayRepository,
  daily: DailyDilemmas,
): Promise<LeagueDay | null> {
  const kept = await days.find(league.id, day);
  if (kept) return kept;
  const dilemma = await daily.dilemmaOf(day, league.ambience);
  return (
    dilemma && LeagueDay.open({ leagueId: league.id, day, timeZone: league.timeZone, dilemma })
  );
}

/** The weekly ranking of the league with the points of the closed days from monday to sunday. */
export async function weeklyRankingOf(
  league: League,
  { monday, sunday }: { readonly monday: string; readonly sunday: string },
  days: LeagueDayRepository,
): Promise<RankedPlayer[]> {
  return weeklyRanking({
    memberIds: league.members.map(({ id }) => id),
    days: (await days.findBetween(league.id, monday, sunday)).flatMap((day) => {
      const points = day.points;
      return points ? [{ day: day.day, points }] : [];
    }),
  });
}

/**
 * Closes the day if it is due at that instant, with the members in the league then: at its
 * midnight, or once every member who plays it has answered. Whether it closed it now.
 */
export function closeIfDue(day: LeagueDay, league: League, at: Date): boolean {
  if (day.closedAt !== null || !day.isClosedAt(at, league.playingMemberIds(day.day))) return false;
  day.close(
    at,
    league.members.map(({ id }) => id),
  );
  return true;
}
