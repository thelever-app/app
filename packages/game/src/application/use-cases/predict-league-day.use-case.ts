import type { LeagueAmbience } from '../../domain/entities/league.ts';
import { LeagueDayNotAnsweredError } from '../../domain/errors/league-day-not-answered.error.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { closeIfDue, leagueOf } from './league-days.ts';

export interface PredictLeagueDayInput {
  readonly leagueId: string;
  readonly identity: string;
  /** The day of the league they answered. */
  readonly day: string;
  /** The ambience of the daily dilemma they answered. */
  readonly ambience: LeagueAmbience;
  readonly votePredictions: readonly VotePrediction[];
}

/**
 * A member who answered a daily dilemma of the day of the league predicts the vote of the members
 * who play and they had not predicted, as those who joined after, until its midnight.
 */
export class PredictLeagueDayUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #clock: Clock;

  constructor(leagues: LeagueRepository, days: LeagueDayRepository, clock: Clock) {
    this.#leagues = leagues;
    this.#days = days;
    this.#clock = clock;
  }

  async execute({
    leagueId,
    identity,
    day: answeredOn,
    ambience,
    votePredictions,
  }: PredictLeagueDayInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    const member = league.memberOf(identity);
    if (!member) throw new NotInTheLeagueError(identity);
    const now = this.#clock.now();
    const day = await this.#days.find(league.id, answeredOn, ambience);
    if (!day) throw new LeagueDayNotAnsweredError(member.id, answeredOn);
    if (closeIfDue(day, league, now)) await this.#days.save(day);
    day.predict({
      memberId: member.id,
      votePredictions,
      playingMemberIds: league.playingMemberIds(answeredOn, day.answeredMemberIds),
      at: now,
    });
    await this.#days.save(day);
  }
}
