import { AlreadyAnsweredTheDayError } from '../errors/already-answered-the-day.error.ts';
import { DilemmaAlreadyReportedError } from '../errors/dilemma-already-reported.error.ts';
import { LeagueDayClosedError } from '../errors/league-day-closed.error.ts';
import { PredictionsMissingError } from '../errors/predictions-missing.error.ts';
import { addDays, startOfDay } from '../services/calendar.ts';
import { checkedVote, ensurePredictionsFit } from '../services/dilemma-rules.ts';
import { pointsOfVotePrediction } from '../services/score-vote-predictions.ts';
import type { VotePrediction } from '../vos/answer.vo.ts';
import { DilemmaVO } from '../vos/dilemma.vo.ts';
import { IdVO } from '../vos/id.vo.ts';

/** The daily dilemma a league plays that day, as the game knows it. */
export interface LeagueDayDilemma {
  readonly dilemmaId: string;
  readonly version: number;
  readonly optionIds: readonly string[];
}

/** What a member answered that day: their vote of the day and their predictions. */
export interface LeagueDayAnswer {
  readonly memberId: string;
  readonly vote: string;
  readonly votePredictions: readonly VotePrediction[];
  readonly answeredAt: Date;
}

export interface LeagueDaySnapshot {
  readonly leagueId: string;
  readonly day: string;
  readonly timeZone: string;
  readonly dilemma: LeagueDayDilemma;
  readonly answers: readonly LeagueDayAnswer[];
  readonly closedAt: Date | null;
  /** The points of each member who counted when it closed; null until then. */
  readonly points: readonly { readonly memberId: string; readonly points: number }[] | null;
  /** The members who reported its dilemma, in the order they did. */
  readonly reportedBy: readonly string[];
  readonly version: number;
}

/**
 * The daily dilemma played in a league (glossary, «Día de la liga»): each member answers with their
 * vote of the day and a prediction of the vote of each other member who plays, until it closes at
 * the midnight of the league or once everyone who plays has answered. Then it keeps the points of
 * each member; its answers are forgotten a day later.
 */
export class LeagueDay {
  readonly #leagueId: IdVO;
  readonly #day: string;
  readonly #timeZone: string;
  readonly #dilemma: DilemmaVO;
  /** In the order they answered. */
  readonly #answers = new Map<string, LeagueDayAnswer>();
  #closedAt: Date | null = null;
  #points: Map<string, number> | null = null;
  readonly #reportedBy = new Set<string>();
  /** Goes up with every change, so two devices that answer at once do not overwrite each other. */
  #version = 0;

  private constructor(leagueId: string, day: string, timeZone: string, dilemma: LeagueDayDilemma) {
    this.#leagueId = new IdVO(leagueId);
    this.#day = day;
    this.#timeZone = timeZone;
    this.#dilemma = new DilemmaVO(dilemma.dilemmaId, dilemma.version, dilemma.optionIds);
  }

  static open({
    leagueId,
    day,
    timeZone,
    dilemma,
  }: {
    readonly leagueId: string;
    readonly day: string;
    /** The one of the league, whose midnight closes the day. */
    readonly timeZone: string;
    readonly dilemma: LeagueDayDilemma;
  }): LeagueDay {
    const opened = new LeagueDay(leagueId, day, timeZone, dilemma);
    opened.#version = 1;
    return opened;
  }

  static fromSnapshot(snapshot: LeagueDaySnapshot): LeagueDay {
    const day = new LeagueDay(snapshot.leagueId, snapshot.day, snapshot.timeZone, snapshot.dilemma);
    for (const answer of snapshot.answers) day.#answers.set(answer.memberId, copyOf(answer));
    day.#closedAt = snapshot.closedAt && new Date(snapshot.closedAt);
    day.#points =
      snapshot.points && new Map(snapshot.points.map(({ memberId, points }) => [memberId, points]));
    for (const memberId of snapshot.reportedBy) day.#reportedBy.add(memberId);
    day.#version = snapshot.version;
    return day;
  }

  get leagueId(): string {
    return this.#leagueId.value;
  }

  get day(): string {
    return this.#day;
  }

  get dilemma(): LeagueDayDilemma {
    const { dilemmaId, version, optionIds } = this.#dilemma;
    return { dilemmaId, version, optionIds: [...optionIds] };
  }

  get version(): number {
    return this.#version;
  }

  /** The instant it closes if not everyone answers before: the next midnight of the league. */
  get endsAt(): Date {
    return startOfDay(addDays(this.#day, 1), this.#timeZone);
  }

  get closedAt(): Date | null {
    return this.#closedAt && new Date(this.#closedAt);
  }

  /** Who answered, in the order they did; nobody once its answers are forgotten. */
  get answeredMemberIds(): readonly string[] {
    return [...this.#answers.keys()];
  }

  /** What that member answered, if they did and it is still kept. */
  answerOf(memberId: string): LeagueDayAnswer | null {
    const answer = this.#answers.get(memberId);
    return answer ? copyOf(answer) : null;
  }

  /** The points of each member who counted when it closed; null while it is open. */
  get points(): ReadonlyMap<string, number> | null {
    return this.#points && new Map(this.#points);
  }

  /**
   * The member answers, once: the vote of the day, an option of the dilemma, and a prediction of
   * the vote of each other member who plays that day, nobody else.
   */
  answer({
    memberId,
    vote,
    votePredictions,
    playingMemberIds,
    at,
  }: {
    readonly memberId: string;
    readonly vote: string;
    readonly votePredictions: readonly VotePrediction[];
    readonly playingMemberIds: readonly string[];
    readonly at: Date;
  }): void {
    if (this.isClosedAt(at, playingMemberIds)) throw new LeagueDayClosedError(this.#day);
    if (this.#answers.has(memberId)) throw new AlreadyAnsweredTheDayError(memberId, this.#day);
    const checked = checkedVote(this.#dilemma, false, vote) as string;
    const playersToPredict = playingMemberIds.filter((other) => other !== memberId);
    ensurePredictionsFit({
      variant: 'nominal',
      dilemma: this.#dilemma,
      playersToPredict,
      votePredictions,
    });
    const predicted = new Set(votePredictions.map(({ playerId }) => playerId));
    const missing = playersToPredict.filter((other) => !predicted.has(other));
    if (missing.length > 0) throw new PredictionsMissingError(missing);
    this.#answers.set(memberId, {
      memberId,
      vote: checked,
      votePredictions: votePredictions.map(({ playerId, vote: predictedVote }) => ({
        playerId,
        vote: predictedVote.trim(),
      })),
      answeredAt: new Date(at),
    });
    this.#version++;
  }

  /**
   * Whether it is closed at that instant: once closed, at the midnight of the league, or once every
   * member who plays has answered, if anyone does.
   */
  isClosedAt(at: Date, playingMemberIds: readonly string[]): boolean {
    if (this.#closedAt !== null || at.getTime() >= this.endsAt.getTime()) return true;
    return (
      playingMemberIds.length > 0 &&
      playingMemberIds.every((memberId) => this.#answers.has(memberId))
    );
  }

  /**
   * Closes it and keeps the points of each member in the league who answered: those of the
   * predictions they got right about the votes of the others in the league. Whoever is not in the
   * league when it closes does not count, though their answer is kept.
   */
  close(at: Date, memberIdsInTheLeague: readonly string[]): void {
    if (this.#closedAt !== null) return;
    const counted = [...this.#answers.values()].filter(({ memberId }) =>
      memberIdsInTheLeague.includes(memberId),
    );
    const votes = new Map(counted.map(({ memberId, vote }) => [memberId, vote]));
    this.#points = new Map(
      counted.map(({ memberId, votePredictions }) => [
        memberId,
        votePredictions.reduce(
          (total, prediction) => total + pointsOfVotePrediction(votes, prediction),
          0,
        ),
      ]),
    );
    this.#closedAt = new Date(Math.min(at.getTime(), this.endsAt.getTime()));
    this.#version++;
  }

  /** The member reports its dilemma to the team, once; nobody else in the league knows. */
  report(memberId: string): void {
    if (this.#reportedBy.has(memberId)) {
      throw new DilemmaAlreadyReportedError(this.#dilemma.dilemmaId);
    }
    this.#reportedBy.add(memberId);
    this.#version++;
  }

  /** Whether the member reported its dilemma, while it is kept. */
  reportedBy(memberId: string): boolean {
    return this.#reportedBy.has(memberId);
  }

  /** Forgets what a member who leaves the league answered, while the day is open. */
  forget(memberId: string): void {
    if (this.#closedAt !== null || !this.#answers.delete(memberId)) return;
    this.#version++;
  }

  /**
   * Forgets everything of a member whose player deleted their data: their answer, what the others
   * predicted about them and their points, also once closed.
   */
  forgetMember(memberId: string): void {
    this.#answers.delete(memberId);
    for (const [other, answer] of this.#answers) {
      this.#answers.set(other, {
        ...answer,
        votePredictions: answer.votePredictions.filter(({ playerId }) => playerId !== memberId),
      });
    }
    this.#points?.delete(memberId);
    this.#reportedBy.delete(memberId);
    this.#version++;
  }

  /** Forgets every answer and who reported, a day after it closed; the points stay. */
  forgetAnswers(): void {
    if (this.#answers.size === 0 && this.#reportedBy.size === 0) return;
    this.#answers.clear();
    this.#reportedBy.clear();
    this.#version++;
  }

  toSnapshot(): LeagueDaySnapshot {
    return {
      leagueId: this.leagueId,
      day: this.#day,
      timeZone: this.#timeZone,
      dilemma: this.dilemma,
      answers: [...this.#answers.values()].map(copyOf),
      closedAt: this.closedAt,
      points:
        this.#points &&
        [...this.#points]
          .map(([memberId, points]) => ({ memberId, points }))
          .sort((a, b) => a.memberId.localeCompare(b.memberId)),
      reportedBy: [...this.#reportedBy],
      version: this.#version,
    };
  }
}

function copyOf(answer: LeagueDayAnswer): LeagueDayAnswer {
  return {
    memberId: answer.memberId,
    vote: answer.vote,
    votePredictions: answer.votePredictions.map(({ playerId, vote }) => ({ playerId, vote })),
    answeredAt: new Date(answer.answeredAt),
  };
}
