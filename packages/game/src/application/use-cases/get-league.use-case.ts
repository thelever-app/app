import type { League, LeagueAmbience } from '../../domain/entities/league.ts';
import type { LeagueDay, LeagueDayDilemma } from '../../domain/entities/league-day.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { addDays, dayOf, weekOf } from '../../domain/services/calendar.ts';
import type { RankedPlayer } from '../../domain/services/rank-by-points.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { DailyDilemmaReading, DailyDilemmas } from '../ports/daily-dilemmas.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { closeIfDue, dayOfLeague, leagueOf, weeklyRankingOf } from './league-days.ts';

/** What every member sees of a closed day: who voted what, who predicted what and the points. */
export interface LeagueDayReveal {
  readonly day: string;
  readonly dilemma: LeagueDayDilemma;
  /** In the language of the device, with how the world voted it. */
  readonly reading: DailyDilemmaReading;
  readonly votes: readonly { readonly memberId: string; readonly vote: string }[];
  readonly votePredictions: readonly ({ readonly memberId: string } & VotePrediction)[];
  readonly points: readonly { readonly memberId: string; readonly points: number }[];
  /** Whether the device has ever liked its dilemma. */
  readonly youLiked: boolean;
}

export interface LeagueView {
  readonly leagueId: string;
  readonly name: string;
  readonly ambience: LeagueAmbience;
  readonly timeZone: string;
  readonly founderId: string;
  /** The member of the device that asks. */
  readonly youId: string;
  readonly members: readonly {
    readonly memberId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly color: string };
    /** 7 days or more without answering: the day does not wait for them nor anyone predicts them. */
    readonly inactive: boolean;
  }[];
  /** Those taken out, only for the founder, who may bring them back. */
  readonly takenOut: readonly {
    readonly memberId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly color: string };
  }[];
  /** The day of the league now; null if the curation team scheduled no daily dilemma for it. */
  readonly today: {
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
    /** Whether the device reported its dilemma; nobody else knows. */
    readonly reported: boolean;
    /** Once it closed. */
    readonly reveal: LeagueDayReveal | null;
  } | null;
  /** The day before, once closed, while its answers are kept. */
  readonly previous: LeagueDayReveal | null;
  readonly week: {
    readonly monday: string;
    readonly sunday: string;
    readonly ranking: readonly RankedPlayer[];
  };
  /** The week before, closed: its ranking and Mentalist of the week. */
  readonly lastWeek: {
    readonly monday: string;
    readonly sunday: string;
    readonly ranking: readonly RankedPlayer[];
  };
}

/**
 * What a member of a league sees of it: its members, the day of the league with who answered, its
 * reveal once it closed, the day before and the rankings of this week and the one before. It
 * closes the days that are due, which keep their points.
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
    const playing = league.playingMemberIds(todayIs);

    const today = await dayOfLeague(league, todayIs, this.#days, this.#daily);
    const yesterday = await this.#days.find(league.id, addDays(todayIs, -1));
    for (const day of [today, yesterday]) {
      if (day && closeIfDue(day, league, now)) await this.#days.save(day);
    }

    const week = weekOf(todayIs);
    const lastWeek = weekOf(addDays(week.monday, -1));
    const memberIds = league.members.map(({ id }) => id);
    const rankingOf = async ({ monday, sunday }: { monday: string; sunday: string }) => ({
      monday,
      sunday,
      ranking: await weeklyRankingOf(league, { monday, sunday }, this.#days),
    });

    const yourAnswer = today?.answerOf(you.id) ?? null;
    return {
      leagueId: league.id,
      name: league.name,
      ambience: league.ambience,
      timeZone: league.timeZone,
      founderId: league.founderId,
      youId: you.id,
      members: league.members.map(({ id, nickname, avatar }) => ({
        memberId: id,
        nickname,
        avatar,
        inactive: !playing.includes(id),
      })),
      takenOut:
        you.id === league.founderId
          ? league.takenOut.map(({ id, nickname, avatar }) => ({ memberId: id, nickname, avatar }))
          : [],
      today: today && {
        day: today.day,
        endsAt: today.endsAt,
        dilemma: today.dilemma,
        reading: await this.#daily.read(today.dilemma, language),
        answered: today.answeredMemberIds.filter((memberId) => memberIds.includes(memberId)),
        missing: playing.filter((memberId) => !today.answeredMemberIds.includes(memberId)),
        yourAnswer: yourAnswer && {
          vote: yourAnswer.vote,
          votePredictions: yourAnswer.votePredictions,
        },
        yourVoteOfTheDay: yourAnswer?.vote ?? (await this.#daily.voteOf(identity, today.dilemma)),
        reported: today.reportedBy(you.id),
        reveal: await this.#revealOf(today, league, language, identity),
      },
      previous: yesterday ? await this.#revealOf(yesterday, league, language, identity) : null,
      week: await rankingOf(week),
      lastWeek: await rankingOf(lastWeek),
    };
  }

  async #revealOf(
    day: LeagueDay,
    league: League,
    language: string,
    identity: string,
  ): Promise<LeagueDayReveal | null> {
    if (day.closedAt === null || day.answeredMemberIds.length === 0) return null;
    return revealOf(
      day,
      league,
      await this.#daily.read(day.dilemma, language),
      await this.#likes.hasLiked(identity, day.dilemma.dilemmaId),
    );
  }
}

/** The reveal of a closed day whose answers are kept, for the members in the league. */
function revealOf(
  day: LeagueDay,
  league: League,
  reading: DailyDilemmaReading,
  youLiked: boolean,
): LeagueDayReveal | null {
  const points = day.points;
  if (day.closedAt === null || points === null || day.answeredMemberIds.length === 0) return null;
  const order = league.members.map(({ id }) => id);
  const answers = order.flatMap((memberId) => {
    const answer = day.answerOf(memberId);
    return answer ? [answer] : [];
  });
  return {
    day: day.day,
    dilemma: day.dilemma,
    reading,
    votes: answers.map(({ memberId, vote }) => ({ memberId, vote })),
    votePredictions: answers.flatMap(({ memberId, votePredictions }) =>
      votePredictions.map((prediction) => ({ memberId, ...prediction })),
    ),
    points: order.flatMap((memberId) => {
      const got = points.get(memberId);
      return got === undefined ? [] : [{ memberId, points: got }];
    }),
    youLiked,
  };
}
