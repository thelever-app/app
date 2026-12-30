import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf, weekOf } from '../../domain/services/calendar.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { PlayedLeagueDays } from '../ports/played-games.port.ts';
import { closeIfDue } from './league-days.ts';
import { playedLeagueDayOf } from './played-games.ts';

/** Days without any answer after which a league is deleted. */
export const LEAGUE_KEPT_WITHOUT_ANSWERS_DAYS = 30;

/**
 * How long the answers of a day of a league are kept once it closes. An hour short of a day, like
 * the data of a room: the sweep passes every hour, so none lasts more than a day.
 */
const ANSWERS_KEPT_AFTER_CLOSING_MS = 23 * 60 * 60 * 1000;

/** How far back the sweep looks for days to close or forget. */
const DAYS_LOOKED_BACK = 14;

export interface SweepLeaguesOutput {
  readonly deletedLeagueIds: readonly string[];
}

/**
 * What a league no longer keeps: it closes the days that are due; forgets the answers of each day 23
 * hours after it closed, handing over what was played and keeping its points; deletes the points of
 * a week when the week after it closes; and deletes the leagues nobody answered in for 30 days, with
 * their days.
 */
export class SweepLeaguesUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #clock: Clock;
  readonly #playedDays: PlayedLeagueDays;
  readonly #runCommand: <T>(command: () => Promise<T>) => Promise<T>;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    clock: Clock,
    playedDays: PlayedLeagueDays,
    /** Runs each league in a command of its own, so one that fails does not undo the others. */
    runCommand: <T>(command: () => Promise<T>) => Promise<T> = (command) => command(),
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#clock = clock;
    this.#playedDays = playedDays;
    this.#runCommand = runCommand;
  }

  async execute(): Promise<SweepLeaguesOutput> {
    const now = this.#clock.now();
    const deletedLeagueIds: string[] = [];
    const failures: unknown[] = [];
    for (const leagueId of await this.#leagues.findAllIds()) {
      try {
        const deleted = await this.#runCommand(() => this.#sweep(leagueId, now));
        if (deleted) deletedLeagueIds.push(leagueId);
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length > 0) throw new AggregateError(failures, 'some leagues could not be swept');
    return { deletedLeagueIds };
  }

  /** Sweeps one league; whether it deleted it. */
  async #sweep(leagueId: string, now: Date): Promise<boolean> {
    const league = await this.#leagues.findById(leagueId);
    if (!league) return false;
    const todayIs = dayOf(now, league.timeZone);
    if (addDays(league.lastActiveDay, LEAGUE_KEPT_WITHOUT_ANSWERS_DAYS) <= todayIs) {
      await this.#days.deleteBefore(league.id, addDays(todayIs, 1));
      await this.#leagues.delete(league.id);
      return true;
    }
    for (const day of await this.#days.findBetween(
      league.id,
      addDays(todayIs, -DAYS_LOOKED_BACK),
      todayIs,
    )) {
      let changed = closeIfDue(day, league, now);
      const closedAt = day.closedAt;
      if (
        closedAt !== null &&
        day.answeredMemberIds.length > 0 &&
        now.getTime() >= closedAt.getTime() + ANSWERS_KEPT_AFTER_CLOSING_MS
      ) {
        await this.#playedDays.record(playedLeagueDayOf(league, day));
        day.forgetAnswers();
        changed = true;
      }
      if (changed) await this.#days.save(day);
    }
    await this.#days.deleteBefore(league.id, addDays(weekOf(todayIs).monday, -7));
    return false;
  }
}
