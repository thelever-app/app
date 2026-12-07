import type { LeagueAmbience } from '../../domain/entities/league.ts';
import { NoDailyDilemmaTodayError } from '../../domain/errors/no-daily-dilemma-today.error.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { dayOf } from '../../domain/services/calendar.ts';
import { DILEMMA_LANGUAGES, type DilemmaLanguage } from '../../domain/vos/room-settings.vo.ts';
import { InvalidReportLanguageError } from '../errors/invalid-report-language.error.ts';
import { InvalidReportReasonError } from '../errors/invalid-report-reason.error.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import {
  REPORT_REASONS,
  type DilemmaReports,
  type ReportReason,
} from '../ports/dilemma-reports.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { dayOfLeague, leagueOf } from './league-days.ts';

export interface ReportLeagueDilemmaInput {
  readonly leagueId: string;
  readonly identity: string;
  /** The ambience of today’s dilemma reported, one the league plays. */
  readonly ambience: LeagueAmbience;
  readonly reason: string;
  readonly comment?: string | null;
  /** The language the member read the dilemma in. */
  readonly language: string;
}

/**
 * A member reports today’s dilemma of the league to Moderation, once, as in a room: nobody else in
 * the league knows.
 */
export class ReportLeagueDilemmaUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #daily: DailyDilemmas;
  readonly #clock: Clock;
  readonly #reports: DilemmaReports;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    daily: DailyDilemmas,
    clock: Clock,
    reports: DilemmaReports,
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#daily = daily;
    this.#clock = clock;
    this.#reports = reports;
  }

  async execute({
    leagueId,
    identity,
    ambience,
    reason,
    comment,
    language,
  }: ReportLeagueDilemmaInput): Promise<void> {
    if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
      throw new InvalidReportReasonError(reason);
    }
    if (!(DILEMMA_LANGUAGES as readonly string[]).includes(language)) {
      throw new InvalidReportLanguageError(language);
    }
    const league = await leagueOf(this.#leagues, leagueId);
    const member = league.memberOf(identity);
    if (!member) throw new NotInTheLeagueError(identity);
    const at = this.#clock.now();
    const todayIs = dayOf(at, league.timeZone);
    const day = await dayOfLeague(league, todayIs, ambience, this.#days, this.#daily);
    if (!day) throw new NoDailyDilemmaTodayError(todayIs);
    day.report(member.id);
    await this.#days.save(day);
    await this.#reports.report({
      dilemmaId: day.dilemma.dilemmaId,
      version: day.dilemma.version,
      reason: reason as ReportReason,
      comment: comment?.trim() || null,
      language: language as DilemmaLanguage,
      identity,
      at,
    });
  }
}
