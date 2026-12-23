import type { League, LeagueAmbience } from '../../domain/entities/league.ts';
import type { LeagueDay } from '../../domain/entities/league-day.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf, weekOf } from '../../domain/services/calendar.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { closeIfDue, daysOfLeague, weeklyRankingOf } from './league-days.ts';

export interface YourLeague {
  readonly leagueId: string;
  readonly name: string;
  readonly dailyDilemmas: readonly LeagueAmbience[];
  /** What is waiting in each daily dilemma the league plays now, if scheduled, classic first. */
  readonly today: readonly {
    readonly ambience: LeagueAmbience;
    /** Whether the device answered it. */
    readonly answered: boolean;
    /** How many who play it have not answered it. */
    readonly missing: number;
    /** The nicknames of who plays it and the device has not predicted since it answered. */
    readonly toPredict: readonly string[];
  }[];
  /** The midnight of the league, when its day closes. */
  readonly endsAt: Date | null;
  /** Whether the reveal of the day before is ready, closed with answers. */
  readonly revealReady: boolean;
  /**
   * Where the device stands in the ranking of the week of the last day revealed, with its points
   * and those of today so far as it sees them; closed when that week is over, as on a Monday with
   * the reveal of the Sunday.
   */
  readonly week: { readonly position: number; readonly points: number; readonly closed: boolean };
  /** The last day the device answered in the league, if it ever did. */
  readonly lastAnsweredOn: string | null;
  /** Whether the device rests in the league, which does not wait for it. */
  readonly resting: boolean;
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
      const today = await daysOfLeague(league, todayIs, this.#days, this.#daily);
      const yesterday = await this.#days.findBetween(
        league.id,
        addDays(todayIs, -1),
        addDays(todayIs, -1),
      );
      for (const day of [...today, ...yesterday]) {
        if (closeIfDue(day, league, now)) await this.#days.save(day);
      }
      const revealReady = yesterday.some(
        (day) => day.closedAt !== null && day.answeredMemberIds.length > 0,
      );
      yours.push({
        leagueId: league.id,
        name: league.name,
        dailyDilemmas: league.dailyDilemmas,
        today: today.map((day) => {
          const answered = day.answeredMemberIds;
          const playing = league.playingMemberIds(todayIs, answered);
          return {
            ambience: day.ambience,
            answered: answered.includes(member.id),
            missing: playing.filter((memberId) => !answered.includes(memberId)).length,
            toPredict: day
              .stillToPredictBy(member.id, playing)
              .flatMap(
                (memberId) => league.members.find(({ id }) => id === memberId)?.nickname ?? [],
              ),
          };
        }),
        endsAt: today[0]?.endsAt ?? null,
        revealReady,
        week: await placeOf(
          member.id,
          league,
          revealReady ? addDays(todayIs, -1) : todayIs,
          todayIs,
          this.#days,
          today,
        ),
        lastAnsweredOn: member.lastAnsweredOn,
        resting: member.resting,
      });
    }
    return yours;
  }
}

/** The leagues of a device, for another context. */
export type ListYourLeagues = Pick<ListYourLeaguesUseCase, 'execute'>;

async function placeOf(
  memberId: string,
  league: League,
  revealedDay: string,
  todayIs: string,
  days: LeagueDayRepository,
  open: readonly LeagueDay[],
): Promise<YourLeague['week']> {
  const week = weekOf(revealedDay);
  const ranking = await weeklyRankingOf(league, week, days, { memberId, open });
  const { position, points } = ranking.find(({ playerId }) => playerId === memberId)!;
  return { position, points, closed: week.monday !== weekOf(todayIs).monday };
}
