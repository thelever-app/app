import type { League, LeagueAmbience } from '../../domain/entities/league.ts';
import type { LeagueDay, LeagueDayDilemma } from '../../domain/entities/league-day.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf, weekOf } from '../../domain/services/calendar.ts';
import type { GameTitle } from '../../domain/services/game-results.ts';
import type { RankedPlayer } from '../../domain/services/rank-by-points.ts';
import { weeklyTitles } from '../../domain/services/weekly-titles.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { DailyDilemmaReading, DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { closeIfDue, daysOfLeague, leagueOf, weeklyRankingOf } from './league-days.ts';

/**
 * What a member sees of the reveal of a day of the league: while open and once they answered, the
 * votes of whom they predicted, who guessed whom among them and the points so far; once closed,
 * everything with the final points.
 */
export interface LeagueDayRevealView {
  readonly day: string;
  readonly ambience: LeagueAmbience;
  readonly dilemma: LeagueDayDilemma;
  /** In the language of the device. */
  readonly reading: DailyDilemmaReading;
  /** Closed at its midnight: the points count for the week and everyone sees everything. */
  readonly final: boolean;
  readonly votes: readonly { readonly memberId: string; readonly vote: string }[];
  readonly votePredictions: readonly ({ readonly memberId: string } & VotePrediction)[];
  readonly points: readonly { readonly memberId: string; readonly points: number }[];
  /** Once closed, the members in the league who played that day and did not answer. */
  readonly didNotAnswer: readonly string[];
  /** Whether the device has ever liked its dilemma. */
  readonly youLiked: boolean;
}

/** A daily dilemma of the day of the league, as a member sees it. */
export interface LeagueTodayView {
  readonly ambience: LeagueAmbience;
  readonly day: string;
  /** Its midnight in the time zone of the league. */
  readonly endsAt: Date;
  readonly dilemma: LeagueDayDilemma;
  /** In the language of the device. */
  readonly reading: DailyDilemmaReading;
  /** Who answered, never what. */
  readonly answered: readonly string[];
  /** Who plays it and has not answered. */
  readonly missing: readonly string[];
  /** What the device answered, once it did. */
  readonly yourAnswer: {
    readonly vote: string;
    readonly votePredictions: readonly VotePrediction[];
  } | null;
  /** The vote of the day the device gave alone or in another league, which it plays here. */
  readonly yourVoteOfTheDay: string | null;
  /** Who plays and the device has not predicted since it answered, as those who joined after. */
  readonly toPredict: readonly string[];
  /** Whether the device reported its dilemma; nobody else knows. */
  readonly reported: boolean;
  /** Once the device answered, so far. */
  readonly reveal: LeagueDayRevealView | null;
}

export interface LeagueView {
  readonly leagueId: string;
  readonly name: string;
  readonly dailyDilemmas: readonly LeagueAmbience[];
  readonly timeZone: string;
  readonly founderId: string;
  /** The member of the device that asks. */
  readonly youId: string;
  readonly members: readonly {
    readonly memberId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
    /** 7 days or more without answering: the day does not wait for them nor anyone predicts them. */
    readonly inactive: boolean;
    /** They rest: nobody waits for them nor predicts them until they answer. */
    readonly resting: boolean;
    /** The last day the member answered in the league, if any. */
    readonly lastAnsweredOn: string | null;
  }[];
  /** Those taken out, only for the founder, who may bring them back. */
  readonly takenOut: readonly {
    readonly memberId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  }[];
  /** Each daily dilemma the league plays now, classic first, if the curation team scheduled it. */
  readonly today: readonly LeagueTodayView[];
  /** Those of the day before, closed, while their answers are kept. */
  readonly previous: readonly LeagueDayRevealView[];
  /** This week, with the points of today so far as the device sees them in the reveal. */
  readonly week: {
    readonly monday: string;
    readonly sunday: string;
    readonly ranking: readonly RankedPlayer[];
  };
  /** The week before, closed: its ranking, Mentalist of the week and titles of the week. */
  readonly lastWeek: {
    readonly monday: string;
    readonly sunday: string;
    readonly ranking: readonly RankedPlayer[];
    /** Closed at the last midnight: today is Monday, the day the league shows its Mentalist. */
    readonly justClosed: boolean;
    /** Its titles won, in their order, with the members in the league. */
    readonly titles: readonly GameTitle[];
  };
}

/**
 * What a member of a league sees of it: its members, each daily dilemma of the day of the league
 * with who answered and its reveal so far, those of the day before and the rankings of this week and
 * the one before. It closes the days that are due, which keep their points.
 */
export class GetLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #daily: DailyDilemmas;
  readonly #clock: Clock;
  readonly #likes: DilemmaLikes;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    daily: DailyDilemmas,
    clock: Clock,
    likes: DilemmaLikes,
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#daily = daily;
    this.#clock = clock;
    this.#likes = likes;
  }

  async execute({
    leagueId,
    identity,
    language,
  }: {
    readonly leagueId: string;
    readonly identity: string;
    /** The language of the device, which it reads the daily dilemma in. */
    readonly language: string;
  }): Promise<LeagueView> {
    const league = await leagueOf(this.#leagues, leagueId);
    const you = league.memberOf(identity);
    if (!you) throw new NotInTheLeagueError(identity);
    const now = this.#clock.now();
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

    const week = weekOf(todayIs);
    const lastWeek = weekOf(addDays(week.monday, -1));
    const memberIds = league.members.map(({ id }) => id);
    const rankingOf = async ({ monday, sunday }: { monday: string; sunday: string }) => ({
      monday,
      sunday,
      ranking: await weeklyRankingOf(league, { monday, sunday }, this.#days, {
        memberId: you.id,
        open: today,
      }),
    });

    const todayViews: LeagueTodayView[] = [];
    for (const day of today) {
      const yourAnswer = day.answerOf(you.id);
      const playing = league.playingMemberIds(todayIs, day.answeredMemberIds);
      todayViews.push({
        ambience: day.ambience,
        day: day.day,
        endsAt: day.endsAt,
        dilemma: day.dilemma,
        reading: await this.#daily.read(day.dilemma, language),
        answered: day.answeredMemberIds.filter((memberId) => memberIds.includes(memberId)),
        missing: playing.filter((memberId) => !day.answeredMemberIds.includes(memberId)),
        yourAnswer: yourAnswer && {
          vote: yourAnswer.vote,
          votePredictions: yourAnswer.votePredictions,
        },
        yourVoteOfTheDay: yourAnswer?.vote ?? (await this.#daily.voteOf(identity, day.dilemma)),
        toPredict: day.stillToPredictBy(you.id, playing),
        reported: day.reportedBy(you.id),
        reveal: await this.#revealOf(day, league, you.id, language, identity),
      });
    }
    const previous: LeagueDayRevealView[] = [];
    for (const day of yesterday) {
      const reveal = await this.#revealOf(day, league, you.id, language, identity);
      if (reveal) previous.push(reveal);
    }
    return {
      leagueId: league.id,
      name: league.name,
      dailyDilemmas: league.dailyDilemmas,
      timeZone: league.timeZone,
      founderId: league.founderId,
      youId: you.id,
      members: league.members.map(({ id, nickname, avatar, lastAnsweredOn, resting }) => ({
        memberId: id,
        nickname,
        avatar,
        inactive: league.isInactive(id, todayIs),
        resting,
        lastAnsweredOn,
      })),
      takenOut:
        you.id === league.founderId
          ? league.takenOut.map(({ id, nickname, avatar }) => ({ memberId: id, nickname, avatar }))
          : [],
      today: todayViews,
      previous,
      week: await rankingOf(week),
      lastWeek: {
        ...(await rankingOf(lastWeek)),
        justClosed: week.monday === todayIs,
        titles: weeklyTitles({
          memberIds,
          tallies: (
            await this.#days.findBetween(league.id, lastWeek.monday, lastWeek.sunday)
          ).flatMap(({ tally }) => (tally ? [tally] : [])),
        }),
      },
    };
  }

  /**
   * What the member sees of the reveal of a day: null before they answer it while open, or once
   * closed if nobody answered; only the members in the league count.
   */
  async #revealOf(
    day: LeagueDay,
    league: League,
    memberId: string,
    language: string,
    identity: string,
  ): Promise<LeagueDayRevealView | null> {
    if (day.answeredMemberIds.length === 0) return null;
    const reveal = day.revealFor(memberId);
    if (!reveal) return null;
    const order = league.members.map(({ id }) => id);
    const inTheLeague = <T extends { readonly memberId: string }>(entries: readonly T[]) =>
      order.flatMap((id) => entries.filter((entry) => entry.memberId === id));
    return {
      day: day.day,
      ambience: day.ambience,
      dilemma: day.dilemma,
      reading: await this.#daily.read(day.dilemma, language),
      final: reveal.final,
      votes: inTheLeague(reveal.votes),
      votePredictions: inTheLeague(reveal.votePredictions).filter(({ playerId }) =>
        order.includes(playerId),
      ),
      points: inTheLeague(reveal.points),
      didNotAnswer: order.filter((id) => reveal.didNotAnswer.includes(id)),
      youLiked: await this.#likes.hasLiked(identity, day.dilemma.dilemmaId, day.dilemma.version),
    };
  }
}
