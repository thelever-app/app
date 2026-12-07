import type { Clock } from '../../domain/ports/clock.port.ts';
import { dayOf } from '../../domain/services/calendar.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { leagueOf } from './league-days.ts';
import { recordUsage } from './record-usage.ts';

/**
 * A member leaves the league, and their answer of the open day goes with them. If they were the
 * founder, the role passes on; a league with nobody left in it but those taken out is deleted.
 */
export class LeaveLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(leagues: LeagueRepository, days: LeagueDayRepository, clock: Clock, usage: Usage) {
    this.#leagues = leagues;
    this.#days = days;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({
    leagueId,
    identity,
  }: {
    readonly leagueId: string;
    readonly identity: string;
  }): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    const member = league.leave(identity);
    const left = { kind: 'league-left', identity, leagueId: league.id, by: 'member' } as const;
    if (league.members.length === 0) {
      await this.#leagues.delete(league.id);
      await recordUsage(this.#usage, left);
      return;
    }
    const todayIs = dayOf(this.#clock.now(), league.timeZone);
    for (const today of await this.#days.findBetween(league.id, todayIs, todayIs)) {
      today.forget(member.id);
      await this.#days.save(today);
    }
    await this.#leagues.save(league);
    await recordUsage(this.#usage, left);
  }
}
