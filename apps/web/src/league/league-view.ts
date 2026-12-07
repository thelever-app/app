import type {
  GameStateDto,
  LeagueAmbienceDto,
  LeagueDto,
  LeagueRankingDto,
  LeagueRevealDto,
  LeagueTodayDto,
} from '@thelever-app/protocol';
import type { SentPlay } from '../game/play-state.ts';

export type Today = LeagueTodayDto;
type Member = LeagueDto['members'][number];

/** What the league shows: the reveal of a daily dilemma, one to play, or nothing today. */
export type LeagueStep =
  | {
      readonly kind: 'reveal';
      readonly reveal: LeagueRevealDto;
      /** Today’s, still open or closed; none for the reveal of the day before. */
      readonly today: Today | undefined;
    }
  | { readonly kind: 'play'; readonly today: Today }
  | { readonly kind: 'none' };

/**
 * Where the league opens: the reveals of the day before while the member has answered nothing today
 * and has not seen them; otherwise the daily dilemma chosen, or the first one still to answer, to
 * play it or, once answered, in its reveal.
 */
export function stepOf(
  league: LeagueDto,
  previousSeen: boolean,
  chosen: LeagueAmbienceDto | undefined,
): LeagueStep {
  const { today, previous } = league;
  if (!previousSeen && previous.length > 0 && today.every(({ yourAnswer }) => !yourAnswer)) {
    const reveal = previous.find(({ ambience }) => ambience === chosen) ?? previous[0]!;
    return { kind: 'reveal', reveal, today: undefined };
  }
  const shown =
    today.find(({ ambience }) => ambience === chosen) ??
    today.find(({ yourAnswer }) => !yourAnswer) ??
    today[0];
  if (!shown) return { kind: 'none' };
  return shown.reveal
    ? { kind: 'reveal', reveal: shown.reveal, today: shown }
    : { kind: 'play', today: shown };
}

/** The daily dilemmas between which the step goes, each one still to answer or not. */
export function tabsOf(
  league: LeagueDto,
  step: LeagueStep,
): readonly { readonly ambience: LeagueAmbienceDto; readonly toAnswer: boolean }[] {
  if (step.kind !== 'reveal') return [];
  return step.today
    ? league.today.map(({ ambience, yourAnswer }) => ({ ambience, toAnswer: !yourAnswer }))
    : league.previous.map(({ ambience }) => ({ ambience, toAnswer: false }));
}

/** The members whose vote the member predicts today: the others who play, inactive ones aside. */
export function toPredictOf(league: LeagueDto): readonly string[] {
  return league.members
    .filter(({ memberId, inactive }) => !inactive && memberId !== league.youId)
    .map(({ memberId }) => memberId);
}

/** The members still to predict who already answered: their vote shows once predicted. */
export function lockedOf(today: Today): readonly string[] {
  return today.toPredict.filter((memberId) => today.answered.includes(memberId));
}

/**
 * A daily dilemma of the day as the screens of a game read it, as a sent game of one dilemma: the
 * members are its players, all of them there, and who has answered shows, never what. Predicting
 * those who came after, only they are to predict.
 */
export function leaguePlayOf(league: LeagueDto, today: Today, only?: readonly string[]): SentPlay {
  const { reading } = today;
  return {
    type: 'sent-game',
    playerId: league.youId,
    round: { position: 0 },
    whoAnswered: true,
    dilemmas: [
      {
        dilemmaId: today.dilemma.dilemmaId,
        text: reading.text,
        options: reading.options,
        category: reading.category,
        personInTheGap: null,
      },
    ],
    answers: [],
    players: league.members.map(({ memberId, nickname, avatar }) => ({
      playerId: memberId,
      nickname,
      avatar,
      answered: today.answered.includes(memberId),
      connected: true,
      left: false,
    })),
    playersToPredict: [...(only ?? toPredictOf(league))],
    reports: [],
    didNotVote: [],
    ranking: null,
    results: null,
  };
}

/** The nickname of a member, said as «Ana (tú)» for whoever sees it; none once they left. */
export function nicknameOf(
  league: LeagueDto,
  memberId: string,
  you: (nickname: string) => string,
): string | undefined {
  const member = memberOf(league, memberId);
  if (!member) return undefined;
  return memberId === league.youId ? you(member.nickname) : member.nickname;
}

function memberOf(league: LeagueDto, memberId: string): Member | undefined {
  return league.members.find((member) => member.memberId === memberId);
}

/** Who guessed whom in a reveal: for each member who voted, those whose vote they predicted right. */
export interface Guesses {
  readonly memberId: string;
  readonly right: readonly string[];
  readonly points: number;
}

/** «Quién acertó a quién», most points first, then in the order they joined. */
export function guessesOf(league: LeagueDto, reveal: LeagueRevealDto): readonly Guesses[] {
  const voteOf = new Map(reveal.votes.map(({ memberId, vote }) => [memberId, vote]));
  const pointsOf = new Map(reveal.points.map(({ memberId, points }) => [memberId, points]));
  const order = league.members.map(({ memberId }) => memberId);
  return reveal.votes
    .map(({ memberId }) => ({
      memberId,
      right: reveal.votePredictions
        .filter((prediction) => prediction.memberId === memberId)
        .filter(({ playerId, vote }) => voteOf.get(playerId) === vote)
        .map(({ playerId }) => playerId)
        .sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      points: pointsOf.get(memberId) ?? 0,
    }))
    .sort((a, b) => b.points - a.points || order.indexOf(a.memberId) - order.indexOf(b.memberId));
}

/** The members still in the league who did not answer the day of the reveal, once it closed. */
export function didNotAnswerOf(league: LeagueDto, reveal: LeagueRevealDto): readonly string[] {
  if (!reveal.final) return [];
  const voted = new Set(reveal.votes.map(({ memberId }) => memberId));
  return league.members
    .filter(({ memberId, inactive }) => !inactive && !voted.has(memberId))
    .map(({ memberId }) => memberId);
}

/** How many members voted each option of the reveal, in the order of the dilemma. */
export function votesByOption(
  reveal: LeagueRevealDto,
): readonly { readonly optionId: string; readonly memberIds: readonly string[] }[] {
  return reveal.reading.options.map(({ optionId }) => ({
    optionId,
    memberIds: reveal.votes.filter(({ vote }) => vote === optionId).map(({ memberId }) => memberId),
  }));
}

/** The Mentalist of a closed week, if anyone scored. */
export function mentalistOf(
  week: LeagueRankingDto,
): LeagueRankingDto['ranking'][number] | undefined {
  return week.ranking.find(({ mentalist }) => mentalist);
}

/** A reveal of a day of a league, as the screen of a room reads it. */
export type LeagueGameReveal = NonNullable<GameStateDto['reveal']>;

/**
 * The reveal of a day as the screens it shares with a room read it: the members still in the
 * league are its players, the dilemma of the day its only one, and who did not answer did not vote.
 */
export function leagueRevealPlayOf(league: LeagueDto, reveal: LeagueRevealDto): SentPlay {
  const { reading } = reveal;
  return {
    type: 'sent-game',
    playerId: league.youId,
    round: { position: 0 },
    dilemmas: [
      {
        dilemmaId: reveal.dilemma.dilemmaId,
        text: reading.text,
        options: reading.options,
        category: reading.category,
        personInTheGap: null,
      },
    ],
    answers: [],
    players: league.members.map(({ memberId, nickname, avatar }) => ({
      playerId: memberId,
      nickname,
      avatar,
      answered: false,
      connected: true,
      left: false,
    })),
    playersToPredict: [],
    reports: [],
    didNotVote: [],
    ranking: null,
    results: null,
  };
}

/**
 * The reveal of a day as that of a round of a room: what each one voted and predicted, so far while
 * the day is open, with no reactions.
 */
export function leagueRevealOf(league: LeagueDto, reveal: LeagueRevealDto): LeagueGameReveal {
  // Who left the league still counts, as the points of the day count them, though nobody draws them.
  const { votes } = reveal;
  const voteOf = new Map(votes.map(({ memberId, vote }) => [memberId, vote]));
  const missing = didNotAnswerOf(league, reveal);
  const yours = reveal.points.find(({ memberId }) => memberId === league.youId);
  return {
    position: 0,
    dilemmaId: reveal.dilemma.dilemmaId,
    distribution: reveal.reading.options.map(({ optionId }) => ({
      optionId,
      count: votes.filter(({ vote }) => vote === optionId).length,
    })),
    tooFewVotes: false,
    voteCount: votes.length,
    didNotVoteCount: missing.length,
    votes: [
      ...votes.map(({ memberId, vote }) => ({ playerId: memberId, vote })),
      ...missing.map((memberId) => ({ playerId: memberId, vote: null })),
    ],
    votePredictions: reveal.votePredictions
      .filter(({ playerId }) => voteOf.has(playerId))
      .map(({ memberId, playerId, vote }) => ({
        playerId: memberId,
        aboutId: playerId,
        vote,
        right: voteOf.get(playerId) === vote,
      })),
    personInTheGap: null,
    personInTheGapHits: null,
    chosenBy: null,
    yourDistributionPrediction: null,
    yourPoints: yours && yours.points > 0 ? yours.points : null,
    dilemmaReactions: [],
    voteReactions: [],
    yourReactions: { dilemma: null, votes: [] },
    youLiked: reveal.youLiked,
  };
}
