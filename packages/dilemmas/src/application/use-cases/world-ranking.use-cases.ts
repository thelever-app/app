import { WorldNickname } from '../../domain/entities/world-nickname.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import { DAILY_AMBIENCES, type DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import { lastDayOf, previousWeekOf, weekOf } from '../../domain/services/world-week.ts';
import { type PredictedShare, WorldPrediction } from '../../domain/vos/world-prediction.vo.ts';
import { MINIMUM_DAILY_WORLD_ANSWERS, WorldResult } from '../../domain/vos/world-result.vo.ts';
import { endsEverywhereOf, keptUntilOf } from '../daily-day.ts';
import { today } from '../daily-dilemma-of.ts';
import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import { NoDailyVoteError } from '../errors/no-daily-vote.error.ts';
import { WorldAlreadyPredictedError } from '../errors/world-already-predicted.error.ts';
import { WorldNicknameNotFoundError } from '../errors/world-nickname-not-found.error.ts';
import { WorldRankingOnlyForAdultsError } from '../errors/world-ranking-only-for-adults.error.ts';
import { WorldResultAlreadySeenError } from '../errors/world-result-already-seen.error.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailyVote, DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldNicknameRepository } from '../ports/world-nickname-repository.port.ts';
import type {
  WorldNicknameReportReason,
  WorldNicknameReports,
} from '../ports/world-nickname-reports.port.ts';
import type { WorldPoints, WorldPointsRepository } from '../ports/world-points-repository.port.ts';
import type { WorldRankingQueries } from '../ports/world-ranking-queries.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The places the world ranking shows besides that of the player: the first 20, ties included. */
export const WORLD_RANKING_FIRST_PLACES = 20;

/** How long a week of the world ranking is kept once it ends everywhere: 8 weeks. */
const CLOSED_WEEK_KEPT_MS = 8 * 7 * MS_PER_DAY;

/**
 * The points a vote of the day scores against the world result last published of its version:
 * none without a prediction of the world, or while the world result has fewer than
 * MINIMUM_DAILY_WORLD_ANSWERS answers.
 */
async function pointsOf(
  vote: DailyVote,
  dilemmaRepository: DilemmaRepository,
  worldResults: WorldResultRepository,
): Promise<number | null> {
  if (!vote.worldPrediction) return null;
  const dilemma = await dilemmaRepository.findVersion(vote.dilemmaId, vote.version);
  // A prediction made on a former version with other options scores nothing.
  if (!dilemma || dilemma.options.length !== vote.worldPrediction.length) return null;
  const counts = await worldResults.publishedCountsOf(vote.dilemmaId, vote.version);
  const result = new WorldResult(dilemma.options.map((_, at) => counts.get(at) ?? 0));
  if (!result.isShownFrom(MINIMUM_DAILY_WORLD_ANSWERS)) return null;
  return result.pointsOf(new WorldPrediction(vote.worldPrediction));
}

/**
 * Every hour, gives the world points of each prediction of the world to the daily dilemmas of the
 * days that have ended everywhere, while their votes are kept: against the world result last
 * published, so the points tell nothing the world result did not. The first points stay.
 */
export class ScoreWorldPointsUseCase {
  readonly #votes: DailyVoteRepository;
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;
  readonly #points: WorldPointsRepository;
  readonly #clock: Clock;

  constructor(
    votes: DailyVoteRepository,
    dilemmaRepository: DilemmaRepository,
    worldResults: WorldResultRepository,
    points: WorldPointsRepository,
    clock: Clock,
  ) {
    this.#votes = votes;
    this.#dilemmaRepository = dilemmaRepository;
    this.#worldResults = worldResults;
    this.#points = points;
    this.#clock = clock;
  }

  async execute(): Promise<void> {
    const now = this.#clock.now();
    const days = [3, 2, 1, 0]
      .map((back) => new Date(now.getTime() - back * MS_PER_DAY).toISOString().slice(0, 10))
      .filter((day) => endsEverywhereOf(day) <= now && now < keptUntilOf(day));
    const scored: WorldPoints[] = [];
    for (const day of days) {
      for (const ambience of DAILY_AMBIENCES) {
        for (const vote of await this.#votes.findOfDay(day, ambience)) {
          const points = await pointsOf(vote, this.#dilemmaRepository, this.#worldResults);
          if (points !== null) scored.push({ identity: vote.identity, day, ambience, points });
        }
      }
    }
    await this.#points.keep(scored);
  }
}

/** Every hour, forgets the weeks of the world ranking that ended everywhere 8 weeks ago. */
export class ForgetClosedWorldWeeksUseCase {
  readonly #points: WorldPointsRepository;
  readonly #clock: Clock;

  constructor(points: WorldPointsRepository, clock: Clock) {
    this.#points = points;
    this.#clock = clock;
  }

  async execute(): Promise<void> {
    const now = this.#clock.now().getTime();
    let kept = weekOf(new Date(now).toISOString().slice(0, 10));
    for (;;) {
      const before = previousWeekOf(kept);
      if (endsEverywhereOf(lastDayOf(before)).getTime() + CLOSED_WEEK_KEPT_MS <= now) break;
      kept = before;
    }
    await this.#points.forgetDaysBefore(kept);
  }
}

export interface WorldNicknameOutput {
  readonly id: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
}

export interface GetWorldRankingInput {
  readonly identity: string;
  /** The day of the device, in its time zone: it must be today somewhere. */
  readonly day: string;
  readonly ambience: DailyAmbience;
  readonly underEighteen: boolean;
}

export interface GetWorldRankingOutput {
  /** From Monday to Sunday, the week of the day of the device. */
  readonly week: { readonly from: string; readonly to: string };
  /** How many have world points this week. */
  readonly players: number;
  /** Where the player stands this week; null without world points in it. */
  readonly mine: { readonly place: number; readonly points: number } | null;
  /** The points the prediction of today will give when the day ends; null if it gives none yet. */
  readonly today: number | null;
  /** The world nickname of the player; null while they show as anonymous. */
  readonly nickname: WorldNicknameOutput | null;
  /** The first places, ties included: each with its world nickname, or null for anonymous. */
  readonly first: readonly {
    readonly place: number;
    readonly points: number;
    readonly nickname: WorldNicknameOutput | null;
    readonly yours: boolean;
  }[];
  /** Where the player finished last week, once it ended everywhere; null if they had no points. */
  readonly lastWeek: { readonly place: number; readonly players: number } | null;
}

/**
 * The world ranking of a daily dilemma (glossary, «Clasificación mundial») in the week of the day
 * of the device: where the player stands, the first places and where they finished last week. The
 * spicy one only for adults (WorldRankingOnlyForAdultsError).
 */
export class GetWorldRankingUseCase {
  readonly #rankings: WorldRankingQueries;
  readonly #nicknames: WorldNicknameRepository;
  readonly #votes: DailyVoteRepository;
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;
  readonly #clock: Clock;

  constructor(
    rankings: WorldRankingQueries,
    nicknames: WorldNicknameRepository,
    votes: DailyVoteRepository,
    dilemmaRepository: DilemmaRepository,
    worldResults: WorldResultRepository,
    clock: Clock,
  ) {
    this.#rankings = rankings;
    this.#nicknames = nicknames;
    this.#votes = votes;
    this.#dilemmaRepository = dilemmaRepository;
    this.#worldResults = worldResults;
    this.#clock = clock;
  }

  async execute({
    identity,
    day,
    ambience,
    underEighteen,
  }: GetWorldRankingInput): Promise<GetWorldRankingOutput> {
    today(day, this.#clock);
    if (ambience === 'spicy' && underEighteen) throw new WorldRankingOnlyForAdultsError();
    const week = weekOf(day);
    const { players, first, mine } = await this.#rankings.standings({
      ambience,
      week,
      identity,
      upTo: WORLD_RANKING_FIRST_PLACES,
    });
    const nicknames = await this.#nicknames.findOfEach([
      identity,
      ...first.map((standing) => standing.identity),
    ]);
    const vote = (await this.#votes.findOf(identity)).find(
      (given) => given.day === day && given.ambience === ambience,
    );
    return {
      week: { from: week, to: lastDayOf(week) },
      players,
      mine: mine && { place: mine.place, points: mine.points },
      today: vote ? await pointsOf(vote, this.#dilemmaRepository, this.#worldResults) : null,
      nickname: outputOf(nicknames.get(identity)),
      first: first.map((standing) => ({
        place: standing.place,
        points: standing.points,
        nickname: outputOf(nicknames.get(standing.identity)),
        yours: standing.identity === identity,
      })),
      lastWeek: await this.#lastWeek(identity, ambience, previousWeekOf(week)),
    };
  }

  async #lastWeek(
    identity: string,
    ambience: DailyAmbience,
    week: string,
  ): Promise<GetWorldRankingOutput['lastWeek']> {
    if (endsEverywhereOf(lastDayOf(week)) > this.#clock.now()) return null;
    const { players, mine } = await this.#rankings.standings({ ambience, week, identity, upTo: 0 });
    return mine && { place: mine.place, players };
  }
}

function outputOf(nickname: WorldNickname | undefined): WorldNicknameOutput | null {
  if (!nickname) return null;
  const { id, nickname: name, avatar } = nickname.toSnapshot();
  return { id, nickname: name, avatar };
}

/** The player chooses their world nickname and avatar (glossary, «Apodo mundial»), or changes them. */
export class ChooseWorldNicknameUseCase {
  readonly #nicknames: WorldNicknameRepository;
  readonly #ids: IdGenerator;

  constructor(nicknames: WorldNicknameRepository, ids: IdGenerator) {
    this.#nicknames = nicknames;
    this.#ids = ids;
  }

  async execute({
    identity,
    nickname,
    avatar,
  }: {
    readonly identity: string;
    readonly nickname: string;
    readonly avatar: WorldNicknameOutput['avatar'];
  }): Promise<void> {
    const chosen = await this.#nicknames.findOf(identity);
    if (chosen) chosen.change({ nickname, avatar });
    await this.#nicknames.save(
      chosen ?? WorldNickname.choose({ id: this.#ids.generate(), identity, nickname, avatar }),
    );
  }
}

/** A player reports a world nickname they see in the world ranking, for the team to decide. */
export class ReportWorldNicknameUseCase {
  readonly #nicknames: WorldNicknameRepository;
  readonly #reports: WorldNicknameReports;
  readonly #clock: Clock;

  constructor(nicknames: WorldNicknameRepository, reports: WorldNicknameReports, clock: Clock) {
    this.#nicknames = nicknames;
    this.#reports = reports;
    this.#clock = clock;
  }

  async execute({
    identity,
    nicknameId,
    reason,
    comment,
  }: {
    readonly identity: string;
    readonly nicknameId: string;
    readonly reason: WorldNicknameReportReason;
    readonly comment: string | null;
  }): Promise<void> {
    const reported = await this.#nicknames.findById(nicknameId);
    if (!reported) throw new WorldNicknameNotFoundError(nicknameId);
    await this.#reports.report({
      nickname: reported.nickname,
      owner: reported.identity,
      reason,
      comment,
      identity,
      at: this.#clock.now(),
    });
  }
}

/**
 * The team withdraws a world nickname it was reported for: its player shows as anonymous again.
 * If the player changed it since, the new one stays.
 */
export class WithdrawWorldNicknameUseCase {
  readonly #nicknames: WorldNicknameRepository;

  constructor(nicknames: WorldNicknameRepository) {
    this.#nicknames = nicknames;
  }

  async execute({
    owner,
    nickname,
  }: {
    readonly owner: string;
    readonly nickname: string;
  }): Promise<void> {
    const chosen = await this.#nicknames.findOf(owner);
    if (chosen?.reads(nickname)) await this.#nicknames.forgetOf(owner);
  }
}

/** Withdraws a world nickname the team decided on. */
export type WithdrawWorldNickname = Pick<WithdrawWorldNicknameUseCase, 'execute'>;

/**
 * Whoever answered the daily dilemma in a league predicts afterwards how the world will split it,
 * for its world points: once (WorldAlreadyPredictedError), and only before seeing how the world
 * voted it (WorldResultAlreadySeenError).
 */
export class PredictTheWorldUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #votes: DailyVoteRepository;
  readonly #clock: Clock;

  constructor(dilemmaRepository: DilemmaRepository, votes: DailyVoteRepository, clock: Clock) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#votes = votes;
    this.#clock = clock;
  }

  async execute({
    identity,
    day,
    ambience,
    worldPrediction,
  }: {
    readonly identity: string;
    /** The day of the device, in its time zone, or of the league: it must be today somewhere. */
    readonly day: string;
    readonly ambience: DailyAmbience;
    /** By the options of the original, as the league reads them in any language. */
    readonly worldPrediction: readonly PredictedShare[];
  }): Promise<void> {
    today(day, this.#clock);
    const vote = (await this.#votes.findOf(identity)).find(
      (given) => given.day === day && given.ambience === ambience,
    );
    if (!vote) throw new NoDailyVoteError(day, ambience);
    if (vote.worldPrediction) throw new WorldAlreadyPredictedError(day, ambience);
    if (vote.worldSeen) throw new WorldResultAlreadySeenError(day, ambience);
    const played = await this.#dilemmaRepository.findVersion(vote.dilemmaId, vote.version);
    if (!played) throw new DilemmaNotFoundError(vote.dilemmaId);
    const prediction = WorldPrediction.of(
      played.options.map(({ id }) => id),
      worldPrediction,
    );
    await this.#votes.save({ ...vote, worldPrediction: prediction.shares });
  }
}

/**
 * Whether to offer whoever just answered the daily dilemma in a league to predict how the world
 * will split it: while their vote of the day has no prediction and they have not seen how the
 * world voted it.
 */
export class CanPredictTheWorldUseCase {
  readonly #votes: DailyVoteRepository;
  readonly #clock: Clock;

  constructor(votes: DailyVoteRepository, clock: Clock) {
    this.#votes = votes;
    this.#clock = clock;
  }

  async execute({
    identity,
    day,
    ambience,
  }: {
    readonly identity: string;
    /** The day of the league: it must be today somewhere. */
    readonly day: string;
    readonly ambience: DailyAmbience;
  }): Promise<boolean> {
    today(day, this.#clock);
    const vote = (await this.#votes.findOf(identity)).find(
      (given) => given.day === day && given.ambience === ambience,
    );
    return vote !== undefined && vote.worldPrediction === null && !vote.worldSeen;
  }
}
