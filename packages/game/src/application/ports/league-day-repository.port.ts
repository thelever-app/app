import type { LeagueDay } from '../../domain/entities/league-day.ts';

export interface LeagueDayRepository {
  save(day: LeagueDay): Promise<void>;
  /** The day of the league, locked for the command in progress, as two members may answer at once. */
  find(leagueId: string, day: string): Promise<LeagueDay | undefined>;
  /** The days of the league from one day to another, both included, in order. */
  findBetween(leagueId: string, from: string, to: string): Promise<LeagueDay[]>;
  /** Deletes the days of the league before that day. */
  deleteBefore(leagueId: string, day: string): Promise<void>;
}
