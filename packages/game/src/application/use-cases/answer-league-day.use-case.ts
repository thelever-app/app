import { NoDailyDilemmaTodayError } from '../../domain/errors/no-daily-dilemma-today.error.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import { OptionNotInDilemmaError } from '../../domain/errors/option-not-in-dilemma.error.ts';
import { VoteMissingError } from '../../domain/errors/vote-missing.error.ts';
import type { LeagueAmbience } from '../../domain/entities/league.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { dayOf } from '../../domain/services/calendar.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { closeIfDue, dayOfLeague, leagueOf } from './league-days.ts';
import { recordUsage } from './record-usage.ts';

export interface AnswerLeagueDayInput {
  readonly leagueId: string;
  readonly identity: string;
  /** The ambience of the daily dilemma answered, one the league plays. */
  readonly ambience: LeagueAmbience;
  /** The option of the original voted; null when the device already gave its vote of the day. */
  readonly optionId: string | null;
  readonly votePredictions: readonly VotePrediction[];
}

/**
 * A member answers a daily dilemma of the day of the league, once: their vote of the day, which
 * they cast here if they had not given it alone or in another league, and a prediction of the vote
 * of each other member who plays. The day stays open until its midnight.
 */
export class AnswerLeagueDayUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #daily: DailyDilemmas;
  readonly #clock: Clock;
  readonly #seals: SealProvider;
  readonly #usage: Usage;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    daily: DailyDilemmas,
    clock: Clock,
    seals: SealProvider,
    usage: Usage,
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#daily = daily;
    this.#clock = clock;
    this.#seals = seals;
    this.#usage = usage;
  }

  async execute({
    leagueId,
    identity,
    ambience,
    optionId,
    votePredictions,
  }: AnswerLeagueDayInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    const member = league.memberOf(identity);
    if (!member) throw new NotInTheLeagueError(identity);
    const now = this.#clock.now();
    const todayIs = dayOf(now, league.timeZone);
    const day = await dayOfLeague(league, todayIs, ambience, this.#days, this.#daily);
    if (!day) throw new NoDailyDilemmaTodayError(todayIs);
    closeIfDue(day, league, now);

    const given = await this.#daily.voteOf(identity, day.dilemma);
    const vote = given ?? optionId;
    if (vote === null) throw new VoteMissingError();
    if (!day.dilemma.optionIds.includes(vote)) {
      throw new OptionNotInDilemmaError(vote, day.dilemma.dilemmaId);
    }
    const playingMemberIds = league.playingMemberIds(todayIs, day.answeredMemberIds);
    day.answer({ memberId: member.id, vote, votePredictions, playingMemberIds, at: now });
    if (given === null) {
      const { underEighteen } = await this.#seals.sealFor(identity);
      await this.#daily.cast({
        identity,
        day: todayIs,
        ambience,
        dilemma: day.dilemma,
        optionId: vote,
        underEighteen,
      });
    }
    league.recordAnswer(member.id, todayIs);
    closeIfDue(day, league, now);
    await this.#days.save(day);
    await this.#leagues.save(league);
    await recordUsage(this.#usage, {
      kind: 'league-answered',
      identity,
      leagueId: league.id,
      playing: playingMemberIds.length,
    });
  }
}
