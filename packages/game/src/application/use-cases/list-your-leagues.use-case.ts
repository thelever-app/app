import type { LeagueAmbience } from '../../domain/entities/league.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf } from '../../domain/services/calendar.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { dayOfLeague } from './league-days.ts';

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
}

/** The leagues the device is a member of, for the home, with what is waiting in each. */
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
      });
    }
    return yours;
  }
}
