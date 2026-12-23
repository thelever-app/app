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
type Predicted = readonly { readonly playerId: string; readonly vote: string }[];

/** Where the league is: its home, or a daily dilemma of today or of the day before. */
export interface LeaguePlace {
  readonly dilemma: LeagueAmbienceDto | undefined;
  /** The daily dilemma of the day before, closed, in place of today's. */
  readonly yesterday: boolean;
}

/** What the league shows: its home, a daily dilemma to play, or the reveal of one. */
export type LeagueStep =
  | { readonly kind: 'home' }
  | {
      readonly kind: 'reveal';
      readonly reveal: LeagueRevealDto;
      /** Today’s, still open or closed; none for the reveal of the day before. */
      readonly today: Today | undefined;
    }
  | { readonly kind: 'play'; readonly today: Today };

/**
 * What the league shows at that place: today's daily dilemma chosen, to play it or, once answered,
 * in its reveal; the reveal of the day before of the one chosen; otherwise, or if it is not there,
 * the home of the league.
 */
export function stepOf(league: LeagueDto, { dilemma, yesterday }: LeaguePlace): LeagueStep {
  if (dilemma === undefined) return { kind: 'home' };
  if (yesterday) {
    const reveal = league.previous.find(({ ambience }) => ambience === dilemma);
    return reveal ? { kind: 'reveal', reveal, today: undefined } : { kind: 'home' };
  }
  const shown = league.today.find(({ ambience }) => ambience === dilemma);
  if (!shown) return { kind: 'home' };
  return shown.reveal
    ? { kind: 'reveal', reveal: shown.reveal, today: shown }
    : { kind: 'play', today: shown };
}

/** The other daily dilemma of today, while the member still has to answer it. */
export function nextOf(league: LeagueDto, shown: Today): LeagueAmbienceDto | undefined {
  return league.today.find(
    ({ ambience, yourAnswer }) => ambience !== shown.ambience && yourAnswer === null,
  )?.ambience;
}

/**
 * What a daily dilemma of today offers on the home of the league: answering it, predicting who came
 * in after the member answered, or its reveal, which everyone sees once it closed.
 */
export function cardOf(today: Today): 'answer' | 'predict' | 'reveal' {
  if (today.reveal?.final) return 'reveal';
  if (!today.yourAnswer) return 'answer';
  return today.toPredict.length > 0 ? 'predict' : 'reveal';
}

/**
 * The members whose vote the member predicts on a daily dilemma of today: the others who play. The
 * inactive ones do not, nor who rests, unless they had already answered it.
 */
export function toPredictOf(league: LeagueDto, today: Today): readonly string[] {
  return league.members
    .filter(
      ({ memberId, inactive, resting }) =>
        memberId !== league.youId && !inactive && (!resting || today.answered.includes(memberId)),
    )
    .map(({ memberId }) => memberId);
}

/** The members still to predict who already answered: their vote shows once predicted. */
export function lockedOf(today: Today): readonly string[] {
  return today.toPredict.filter((memberId) => today.answered.includes(memberId));
}

/** Whether those still to predict have answered today's dilemma: all of them, some or none. */
export function answeredAmong(today: Today, memberIds: readonly string[]): 'all' | 'some' | 'none' {
  const answered = memberIds.filter((memberId) => today.answered.includes(memberId)).length;
  if (answered === 0) return 'none';
  return answered === memberIds.length ? 'all' : 'some';
}

/** The predictions of an answer about members who are to predict, as the league stands now. */
export function predictionsAbout<T extends { readonly playerId: string }>(
  votePredictions: readonly T[],
  toPredict: readonly string[],
): T[] {
  return votePredictions.filter(({ playerId }) => toPredict.includes(playerId));
}

/**
 * A daily dilemma of the day as the screens of a game read it, as a sent game of one dilemma: the
 * members are its players, all of them there, and who has answered is known, never what. Predicting
 * those who came after, only they are to predict. An answer the server did not take stays on
 * screen, but for what it predicted about who no longer plays.
 */
export function leaguePlayOf(
  league: LeagueDto,
  today: Today,
  only?: readonly string[],
  kept?: {
    readonly vote?: string | null | undefined;
    readonly votePredictions?: Predicted | undefined;
  },
): SentPlay {
  const { reading } = today;
  const playersToPredict = [...(only ?? toPredictOf(league, today))];
  return {
    type: 'sent-game',
    playerId: league.youId,
    round: { position: 0 },
    dilemmas: [
      {
        dilemmaId: today.dilemma.dilemmaId,
        text: reading.text,
        options: reading.options,
        category: reading.category,
        personInTheGap: null,
        private: false,
      },
    ],
    answers: kept
      ? [
          {
            dilemmaId: today.dilemma.dilemmaId,
            vote: kept.vote ?? null,
            votePredictions: predictionsAbout(kept.votePredictions ?? [], playersToPredict),
            distributionPrediction: null,
            ready: false,
          },
        ]
      : [],
    players: league.members.map(({ memberId, nickname, avatar }) => ({
      playerId: memberId,
      nickname,
      avatar,
      answered: today.answered.includes(memberId),
      connected: true,
      left: false,
    })),
    playersToPredict,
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

/**
 * The members still in the league who did not answer the day of the reveal, once it closed; not who
 * is inactive nor who rests, whom nobody waits for.
 */
export function didNotAnswerOf(league: LeagueDto, reveal: LeagueRevealDto): readonly string[] {
  if (!reveal.final) return [];
  const voted = new Set(reveal.votes.map(({ memberId }) => memberId));
  return league.members
    .filter(({ memberId, inactive, resting }) => !inactive && !resting && !voted.has(memberId))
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
        private: false,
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
    private: false,
    createdByYou: false,
    yourDistributionPrediction: null,
    yourPoints: yours && yours.points > 0 ? yours.points : null,
    dilemmaReactions: [],
    voteReactions: [],
    yourReactions: { dilemma: null, votes: [] },
    youLiked: reveal.youLiked,
  };
}
