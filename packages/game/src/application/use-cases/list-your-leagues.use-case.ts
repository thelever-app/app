import type { League, LeagueAmbience } from '../../domain/entities/league.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf, weekOf } from '../../domain/services/calendar.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { closeIfDue, dayOfLeague, weeklyRankingOf } from './league-days.ts';

export interface YourLeague {
  readonly leagueId: string;
  readonly name: string;
  readonly ambience: LeagueAmbience;
  /** Whether the device answered the day of the league. */
  readonly answered: boolean;
  /** How many who play the day of the league have not answered it. */
  readonly missing: number;
  /** The midnight of the league, when its day closes if not everyone answers before. */
  readonly endsAt: Date | null;
  /** Whether the reveal of a day is ready: today's, once closed, or yesterday's. */
  readonly revealReady: boolean;
  /**
   * Where the device stands in the ranking of the week of the last day revealed, with its points;
   * closed when that week is over, as on a Monday with the reveal of the Sunday.
   */
  readonly week: { readonly position: number; readonly points: number; readonly closed: boolean };
}

/**
 * The leagues the device is a member of, for the home, with what is waiting in each. As on opening
 * a league, it closes the days that are due, so the ranking counts their points.
 */
export class ListYourLeaguesUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #daily: DailyDilemmas;
  readonly #clock: Clock;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    daily: DailyDilemmas,
    clock: Clock,
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#daily = daily;
    this.#clock = clock;
  }

  async execute({ identity }: { readonly identity: string }): Promise<YourLeague[]> {
    const now = this.#clock.now();
    const yours: YourLeague[] = [];
    for (const leagueId of await this.#leagues.findIdsWith(identity)) {
      const league = await this.#leagues.findById(leagueId);
      const member = league?.memberOf(identity);
      if (!league || !member) continue;
      const todayIs = dayOf(now, league.timeZone);
      const playing = league.playingMemberIds(todayIs);
      const today = await dayOfLeague(league, todayIs, this.#days, this.#daily);
      const yesterday = await this.#days.find(league.id, addDays(todayIs, -1));
      for (const day of [today, yesterday]) {
        if (day && closeIfDue(day, league, now)) await this.#days.save(day);
      }
      const answered = today?.answeredMemberIds ?? [];
      const closedWithAnswers = (day: typeof today | undefined) =>
        !!day &&
        day.answeredMemberIds.length > 0 &&
        day.isClosedAt(now, league.playingMemberIds(day.day));
      yours.push({
        leagueId: league.id,
        name: league.name,
        ambience: league.ambience,
        answered: answered.includes(member.id),
        missing: playing.filter((memberId) => !answered.includes(memberId)).length,
        endsAt: today?.endsAt ?? null,
        revealReady: closedWithAnswers(today) || closedWithAnswers(yesterday),
        week: await placeOf(
          member.id,
          league,
          !closedWithAnswers(today) && yesterday && closedWithAnswers(yesterday)
            ? yesterday.day
            : todayIs,
          todayIs,
          this.#days,
        ),
      });
    }
    return yours;
  }
}

async function placeOf(
  memberId: string,
  league: League,
  revealedDay: string,
  todayIs: string,
  days: LeagueDayRepository,
): Promise<YourLeague['week']> {
  const week = weekOf(revealedDay);
  const ranking = await weeklyRankingOf(league, week, days);
  const { position, points } = ranking.find(({ playerId }) => playerId === memberId)!;
  return { position, points, closed: week.monday !== weekOf(todayIs).monday };
}
