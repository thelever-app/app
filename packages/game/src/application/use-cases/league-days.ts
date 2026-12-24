import type { League, LeagueAmbience } from '../../domain/entities/league.ts';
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
 * That day of the league with the daily dilemma of that ambience: the one kept, or a new one if the
 * league plays it and the curation team scheduled one; null if not.
 */
export async function dayOfLeague(
  league: League,
  day: string,
  ambience: LeagueAmbience,
  days: LeagueDayRepository,
  daily: DailyDilemmas,
): Promise<LeagueDay | null> {
  if (!league.plays(ambience)) return null;
  const kept = await days.find(league.id, day, ambience);
  if (kept) return kept;
  const dilemma = await daily.dilemmaOf(day, ambience);
  return (
    dilemma &&
    LeagueDay.open({ leagueId: league.id, day, ambience, timeZone: league.timeZone, dilemma })
  );
}

/** The days of the league that day, one per daily dilemma it plays and was scheduled, classic first. */
export async function daysOfLeague(
  league: League,
  day: string,
  days: LeagueDayRepository,
  daily: DailyDilemmas,
): Promise<LeagueDay[]> {
  const found: LeagueDay[] = [];
  for (const ambience of league.dailyDilemmas) {
    const opened = await dayOfLeague(league, day, ambience, days, daily);
    if (opened) found.push(opened);
  }
  return found;
}

/**
 * The weekly ranking of the league with the points of the closed days from monday to sunday and, of
 * those still open, the points so far as the member sees them in the reveal: only with the votes
 * they predicted, so nothing gives away a vote; none before they answer.
 */
export async function weeklyRankingOf(
  league: League,
  { monday, sunday }: { readonly monday: string; readonly sunday: string },
  days: LeagueDayRepository,
  { memberId, open }: { readonly memberId: string; readonly open: readonly LeagueDay[] },
): Promise<RankedPlayer[]> {
  const closed = (await days.findBetween(league.id, monday, sunday)).flatMap((day) => {
    const points = day.points;
    return points ? [{ day: day.day, points }] : [];
  });
  const soFar = open
    .filter((day) => day.closedAt === null && day.day >= monday && day.day <= sunday)
    .flatMap((day) => {
      const reveal = day.revealFor(memberId);
      return reveal
        ? [{ day: day.day, points: new Map(reveal.points.map((p) => [p.memberId, p.points])) }]
        : [];
    });
  return weeklyRanking({
    memberIds: league.members.map(({ id }) => id),
    days: [...closed, ...soFar],
  });
}

/**
 * Closes the day if it is due at that instant, its midnight, with the members in the league then.
 * Whether it closed it now.
 */
export function closeIfDue(day: LeagueDay, league: League, at: Date): boolean {
  if (day.closedAt !== null || !day.isClosedAt(at)) return false;
  day.close(
    at,
    league.members.map(({ id }) => id),
    league.playingMemberIds(day.day, day.answeredMemberIds),
  );
  return true;
}
