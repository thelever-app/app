import { AlreadyAnsweredTheDayError } from '../errors/already-answered-the-day.error.ts';
import { DilemmaAlreadyReportedError } from '../errors/dilemma-already-reported.error.ts';
import { LeagueDayClosedError } from '../errors/league-day-closed.error.ts';
import { LeagueDayNotAnsweredError } from '../errors/league-day-not-answered.error.ts';
import { PredictionsMissingError } from '../errors/predictions-missing.error.ts';
import { addDays, startOfDay } from '../services/calendar.ts';
import { checkedVote, ensurePredictionsFit } from '../services/dilemma-rules.ts';
import { pointsOfVotePrediction } from '../services/score-vote-predictions.ts';
import type { VotePrediction } from '../vos/answer.vo.ts';
import { DilemmaVO } from '../vos/dilemma.vo.ts';
import { IdVO } from '../vos/id.vo.ts';
import type { LeagueAmbience } from './league.ts';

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

/** What a member sees of the day of the league: theirs and that of whom they predicted, or all once closed. */
export interface LeagueDayReveal {
  /** Closed: the points are final and everyone sees everything. */
  readonly final: boolean;
  readonly votes: readonly { readonly memberId: string; readonly vote: string }[];
  readonly votePredictions: readonly ({ readonly memberId: string } & VotePrediction)[];
  /** So far while open, with the votes the member sees; those it kept once closed. */
  readonly points: readonly { readonly memberId: string; readonly points: number }[];
  /** Once closed, who played that day and did not answer. */
  readonly didNotAnswer: readonly string[];
}

/**
 * What the titles of the week count of a closed day, never a vote: with the members who counted
 * when it closed, whether the option of each one who answered had fewer votes than the most voted or
 * was the most voted alone among two or more, and each prediction about one who answered, whether right and its points.
 */
export interface LeagueDayTally {
  readonly votes: readonly {
    readonly memberId: string;
    readonly minority: boolean;
    readonly majority: boolean;
  }[];
  readonly hits: readonly {
    readonly memberId: string;
    readonly aboutId: string;
    readonly right: boolean;
    readonly points: number;
  }[];
}

export interface LeagueDaySnapshot {
  readonly leagueId: string;
  readonly day: string;
  /** The one of its daily dilemma: a league that plays both has two days each date. */
  readonly ambience: LeagueAmbience;
  readonly timeZone: string;
  readonly dilemma: LeagueDayDilemma;
  readonly answers: readonly LeagueDayAnswer[];
  readonly closedAt: Date | null;
  /** The points of each member who counted when it closed; null until then. */
  readonly points: readonly { readonly memberId: string; readonly points: number }[] | null;
  /** What the titles of the week count, kept with the points; null until it closes. */
  readonly tally: LeagueDayTally | null;
  /** Who played and had not answered when it closed, until its answers are forgotten. */
  readonly didNotAnswer: readonly string[];
  /** The members who reported its dilemma, in the order they did. */
  readonly reportedBy: readonly string[];
  readonly version: number;
}

/**
 * A daily dilemma played in a league (glossary, «Día de la liga»): each member answers with their
 * vote of the day and a prediction of the vote of each other member who plays, and predicts later
 * whoever joins after, until it closes at the midnight of the league, even if everyone answered, as
 * the league may grow. Then it keeps the points of each member; its answers are forgotten almost
 * a day later.
 */
export class LeagueDay {
  readonly #leagueId: IdVO;
  readonly #day: string;
  readonly #ambience: LeagueAmbience;
  readonly #timeZone: string;
  readonly #dilemma: DilemmaVO;
  /** In the order they answered. */
  readonly #answers = new Map<string, LeagueDayAnswer>();
  #closedAt: Date | null = null;
  #points: Map<string, number> | null = null;
  #tally: LeagueDayTally | null = null;
  readonly #didNotAnswer = new Set<string>();
  readonly #reportedBy = new Set<string>();
  /** Goes up with every change, so two devices that answer at once do not overwrite each other. */
  #version = 0;

  private constructor(
    leagueId: string,
    day: string,
    ambience: LeagueAmbience,
    timeZone: string,
    dilemma: LeagueDayDilemma,
  ) {
    this.#leagueId = new IdVO(leagueId);
    this.#day = day;
    this.#ambience = ambience;
    this.#timeZone = timeZone;
    this.#dilemma = new DilemmaVO(dilemma.dilemmaId, dilemma.version, dilemma.optionIds);
  }

  static open({
    leagueId,
    day,
    ambience,
    timeZone,
    dilemma,
  }: {
    readonly leagueId: string;
    readonly day: string;
    readonly ambience: LeagueAmbience;
    /** The one of the league, whose midnight closes the day. */
    readonly timeZone: string;
    readonly dilemma: LeagueDayDilemma;
  }): LeagueDay {
    const opened = new LeagueDay(leagueId, day, ambience, timeZone, dilemma);
    opened.#version = 1;
    return opened;
  }

  static fromSnapshot(snapshot: LeagueDaySnapshot): LeagueDay {
    const day = new LeagueDay(
      snapshot.leagueId,
      snapshot.day,
      snapshot.ambience,
      snapshot.timeZone,
      snapshot.dilemma,
    );
    for (const answer of snapshot.answers) day.#answers.set(answer.memberId, copyOf(answer));
    day.#closedAt = snapshot.closedAt && new Date(snapshot.closedAt);
    day.#points =
      snapshot.points && new Map(snapshot.points.map(({ memberId, points }) => [memberId, points]));
    day.#tally = snapshot.tally && copyOfTally(snapshot.tally);
    for (const memberId of snapshot.didNotAnswer) day.#didNotAnswer.add(memberId);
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

  get ambience(): LeagueAmbience {
    return this.#ambience;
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

  /** What the titles of the week count of it; null while it is open. */
  get tally(): LeagueDayTally | null {
    return this.#tally && copyOfTally(this.#tally);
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
    if (this.isClosedAt(at)) throw new LeagueDayClosedError(this.#day);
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
   * A member who answered predicts the vote of members who play and they had not predicted, as
   * those who joined after; never again those they already predicted.
   */
  predict({
    memberId,
    votePredictions,
    playingMemberIds,
    at,
  }: {
    readonly memberId: string;
    readonly votePredictions: readonly VotePrediction[];
    readonly playingMemberIds: readonly string[];
    readonly at: Date;
  }): void {
    if (this.isClosedAt(at)) throw new LeagueDayClosedError(this.#day);
    const answer = this.#answers.get(memberId);
    if (!answer) throw new LeagueDayNotAnsweredError(memberId, this.#day);
    ensurePredictionsFit({
      variant: 'nominal',
      dilemma: this.#dilemma,
      playersToPredict: this.stillToPredictBy(memberId, playingMemberIds),
      votePredictions,
    });
    this.#answers.set(memberId, {
      ...answer,
      votePredictions: [
        ...answer.votePredictions,
        ...votePredictions.map(({ playerId, vote }) => ({ playerId, vote: vote.trim() })),
      ],
    });
    this.#version++;
  }

  /** The members who play and a member who answered has not predicted yet, while it is open. */
  stillToPredictBy(memberId: string, playingMemberIds: readonly string[]): readonly string[] {
    const answer = this.#answers.get(memberId);
    if (this.#closedAt !== null || !answer) return [];
    const predicted = new Set(answer.votePredictions.map(({ playerId }) => playerId));
    return playingMemberIds.filter((other) => other !== memberId && !predicted.has(other));
  }

  /**
   * What the member sees of it: while open and once they answered, their vote and that of whom
   * they predicted who answered, who predicted what about them, and the points so far with those
   * votes alone, so nothing gives away a vote they have not predicted; once closed, everything with
   * the final points.
   */
  revealFor(memberId: string): LeagueDayReveal | null {
    const answers = [...this.#answers.values()];
    if (this.#closedAt !== null) {
      return {
        final: true,
        votes: answers.map(({ memberId: id, vote }) => ({ memberId: id, vote })),
        votePredictions: answers.flatMap(({ memberId: id, votePredictions }) =>
          votePredictions.map((prediction) => ({ memberId: id, ...prediction })),
        ),
        points: [...(this.#points ?? [])].map(([id, points]) => ({ memberId: id, points })),
        didNotAnswer: [...this.#didNotAnswer],
      };
    }
    const own = this.#answers.get(memberId);
    if (!own) return null;
    const predicted = new Set(own.votePredictions.map(({ playerId }) => playerId));
    const seen = answers.filter(({ memberId: id }) => id === memberId || predicted.has(id));
    const votes = new Map(seen.map(({ memberId: id, vote }) => [id, vote]));
    const aboutSeen = (predictions: readonly VotePrediction[]) =>
      predictions.filter(({ playerId }) => votes.has(playerId));
    return {
      final: false,
      votes: seen.map(({ memberId: id, vote }) => ({ memberId: id, vote })),
      votePredictions: seen.flatMap(({ memberId: id, votePredictions }) =>
        aboutSeen(votePredictions).map((prediction) => ({ memberId: id, ...prediction })),
      ),
      points: seen.map(({ memberId: id, votePredictions }) => ({
        memberId: id,
        points: aboutSeen(votePredictions).reduce(
          (total, prediction) => total + pointsOfVotePrediction(votes, prediction),
          0,
        ),
      })),
      didNotAnswer: [],
    };
  }

  /** Whether it is closed at that instant: once closed, or from the midnight of the league. */
  isClosedAt(at: Date): boolean {
    return this.#closedAt !== null || at.getTime() >= this.endsAt.getTime();
  }

  /**
   * Closes it and keeps the points of each member in the league who answered: those of the
   * predictions they got right about the votes of the others in the league, with what the titles of
   * the week count. Whoever is not in the league when it closes does not count, though their answer
   * is kept. It also keeps who played and did not answer.
   */
  close(
    at: Date,
    memberIdsInTheLeague: readonly string[],
    playingMemberIds: readonly string[],
  ): void {
    if (this.#closedAt !== null) return;
    for (const memberId of playingMemberIds) {
      if (!this.#answers.has(memberId)) this.#didNotAnswer.add(memberId);
    }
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
    const tallied = new Map<string, number>();
    for (const vote of votes.values()) tallied.set(vote, (tallied.get(vote) ?? 0) + 1);
    const most = Math.max(0, ...tallied.values());
    const tops = [...tallied.values()].filter((count) => count === most).length;
    this.#tally = {
      votes: counted.map(({ memberId, vote }) => ({
        memberId,
        minority: tallied.get(vote)! < most,
        majority: votes.size > 1 && tallied.get(vote) === most && tops === 1,
      })),
      hits: counted.flatMap(({ memberId, votePredictions }) =>
        votePredictions
          .filter(({ playerId }) => votes.has(playerId))
          .map((prediction) => ({
            memberId,
            aboutId: prediction.playerId,
            right: votes.get(prediction.playerId) === prediction.vote,
            points: pointsOfVotePrediction(votes, prediction),
          })),
      ),
    };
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
    this.#didNotAnswer.delete(memberId);
    if (this.#tally) {
      this.#tally = {
        votes: this.#tally.votes.filter((vote) => vote.memberId !== memberId),
        hits: this.#tally.hits.filter(
          (hit) => hit.memberId !== memberId && hit.aboutId !== memberId,
        ),
      };
    }
    this.#reportedBy.delete(memberId);
    this.#version++;
  }

  /**
   * Forgets every answer, who did not answer and who reported, almost a day after it closed; the
   * points and the tally stay.
   */
  forgetAnswers(): void {
    const kept = this.#answers.size + this.#didNotAnswer.size + this.#reportedBy.size;
    if (kept === 0) return;
    this.#answers.clear();
    this.#didNotAnswer.clear();
    this.#reportedBy.clear();
    this.#version++;
  }

  toSnapshot(): LeagueDaySnapshot {
    return {
      leagueId: this.leagueId,
      day: this.#day,
      ambience: this.#ambience,
      timeZone: this.#timeZone,
      dilemma: this.dilemma,
      answers: [...this.#answers.values()].map(copyOf),
      closedAt: this.closedAt,
      points:
        this.#points &&
        [...this.#points]
          .map(([memberId, points]) => ({ memberId, points }))
          .sort((a, b) => a.memberId.localeCompare(b.memberId)),
      tally: this.#tally && copyOfTally(this.#tally),
      didNotAnswer: [...this.#didNotAnswer],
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

/** A copy, by member and then by whom they predicted, as the points. */
function copyOfTally(tally: LeagueDayTally): LeagueDayTally {
  return {
    votes: tally.votes
      .map((vote) => ({ ...vote }))
      .sort((a, b) => a.memberId.localeCompare(b.memberId)),
    hits: tally.hits
      .map((hit) => ({ ...hit }))
      .sort((a, b) => a.memberId.localeCompare(b.memberId) || a.aboutId.localeCompare(b.aboutId)),
  };
}
