import { type PredictedShare, WorldPrediction } from '../../domain/vos/world-prediction.vo.ts';
import { MINIMUM_DAILY_WORLD_ANSWERS } from '../../domain/vos/world-result.vo.ts';
import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import { ballotOf } from '../ballot.ts';
import { keptUntilOf } from '../daily-day.ts';
import { inLanguage, scheduledOriginal, today } from '../daily-dilemma-of.ts';
import { AlreadyVotedError } from '../errors/already-voted.error.ts';
import { DilemmaOnlyForAdultsError } from '../errors/dilemma-only-for-adults.error.ts';
import { NoDailyDilemmaError } from '../errors/no-daily-dilemma.error.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

export interface CastDailyVoteInput {
  readonly identity: string;
  /** The day of the device, in its time zone, or of the league: it must be today somewhere. */
  readonly day: string;
  readonly ambience: DailyAmbience;
  /** The language the option was read in. */
  readonly language: string;
  readonly optionId: string;
  /**
   * The share of the world predicted for each option as read, alone; null for a vote given in a
   * league.
   */
  readonly worldPrediction: readonly PredictedShare[] | null;
  readonly underEighteen: boolean;
  /** The version a league plays, the one of when its day opened; the current one if none. */
  readonly version?: number;
}

export interface CastDailyVoteOutput {
  readonly dilemmaId: string;
  readonly version: number;
  /** The position of the option voted, the same in every translation. */
  readonly position: number;
}

/**
 * The player votes a daily dilemma, alone or in a league, once (AlreadyVotedError the second time):
 * the vote counts once in the world result and is kept a day after the day ends everywhere, then
 * only its count stays. The vote that brings the answers to MINIMUM_DAILY_WORLD_ANSWERS publishes
 * the world result of that version for the first time, without waiting for the hour: there was no
 * result before to compare it with. Never the spicy one from someone under 18.
 */
export class CastDailyVoteUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #schedule: DailySchedule;
  readonly #votes: DailyVoteRepository;
  readonly #worldResults: WorldResultRepository;
  readonly #clock: Clock;

  constructor(
    dilemmaRepository: DilemmaRepository,
    schedule: DailySchedule,
    votes: DailyVoteRepository,
    worldResults: WorldResultRepository,
    clock: Clock,
  ) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#schedule = schedule;
    this.#votes = votes;
    this.#worldResults = worldResults;
    this.#clock = clock;
  }

  async execute({
    identity,
    day,
    ambience,
    language,
    optionId,
    worldPrediction,
    underEighteen,
    version,
  }: CastDailyVoteInput): Promise<CastDailyVoteOutput> {
    today(day, this.#clock);
    const original = await scheduledOriginal(
      this.#dilemmaRepository,
      this.#schedule,
      day,
      ambience,
    );
    if (!original) throw new NoDailyDilemmaError(day, ambience);
    const played =
      version === undefined || version === original.version
        ? original
        : await this.#dilemmaRepository.findVersion(original.id, version);
    if (!played) throw new NoDailyDilemmaError(day, ambience);
    const given = await this.#votes.findOf(identity);
    if (given.some((vote) => vote.day === day && vote.ambience === ambience)) {
      throw new AlreadyVotedError(original.id, played.version);
    }
    if (underEighteen && !played.isSuitableForMinors()) {
      throw new DilemmaOnlyForAdultsError(original.publicId);
    }
    const read = await inLanguage(this.#dilemmaRepository, played, language);
    const ballot = ballotOf(read, optionId);
    const prediction =
      worldPrediction &&
      WorldPrediction.of(
        read.options.map(({ id }) => id),
        worldPrediction,
      );
    // Not counted again if the identity already voted that version alone, on the public web or
    // before withdrawing the game consent: its vote of the day is still this one.
    await this.#worldResults.countVote(identity, ballot);
    await this.#votes.save({
      identity,
      day,
      ambience,
      dilemmaId: ballot.dilemmaId,
      version: ballot.version,
      position: ballot.position,
      worldPrediction: prediction?.shares ?? null,
      keptUntil: keptUntilOf(day),
    });
    const { dilemmaId, version: voted } = ballot;
    if ((await this.#worldResults.publishedCountsOf(dilemmaId, voted)).size === 0) {
      await this.#worldResults.publish(MINIMUM_DAILY_WORLD_ANSWERS, [
        { dilemmaId, version: voted },
      ]);
    }
    return { dilemmaId: ballot.dilemmaId, version: ballot.version, position: ballot.position };
  }
}

/** Casts the vote of the day of an identity, alone or in a league. */
export type CastDailyVote = Pick<CastDailyVoteUseCase, 'execute'>;
