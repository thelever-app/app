import type { LeagueDto, LeagueRankingDto, LeagueRevealDto } from '@thelever-app/protocol';
import type { SentPlay } from '../game/play-state.ts';

export type Today = NonNullable<LeagueDto['today']>;
type Member = LeagueDto['members'][number];

/** What the league shows on opening it: the reveal of a day, today's dilemma or the week. */
export type LeagueStep =
  | { readonly kind: 'reveal'; readonly reveal: LeagueRevealDto }
  | { readonly kind: 'play'; readonly today: Today }
  | { readonly kind: 'answered'; readonly today: Today }
  | { readonly kind: 'none' };

/**
 * Where the league opens: the reveal of today once it has closed; otherwise today's dilemma, the
 * reveal of the day before first while the member has not answered today and has not seen it yet;
 * and once answered, who is missing.
 */
export function stepOf(league: LeagueDto, previousSeen: boolean): LeagueStep {
  const { today, previous } = league;
  if (today?.reveal) return { kind: 'reveal', reveal: today.reveal };
  if (previous && !previousSeen && !today?.yourAnswer) return { kind: 'reveal', reveal: previous };
  if (!today) return { kind: 'none' };
  return today.yourAnswer ? { kind: 'answered', today } : { kind: 'play', today };
}

/** The members whose vote the member predicts today: the others who play, inactive ones aside. */
export function toPredictOf(league: LeagueDto): readonly string[] {
  return league.members
    .filter(({ memberId, inactive }) => !inactive && memberId !== league.youId)
    .map(({ memberId }) => memberId);
}

/**
 * Today's dilemma as the screens of a game read it, as a sent game of one dilemma: the members are
 * its players, all of them there, and who has answered shows, never what.
 */
export function leaguePlayOf(league: LeagueDto, today: Today): SentPlay {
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
    playersToPredict: [...toPredictOf(league)],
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

/** The members still in the league who did not answer the day of the reveal. */
export function didNotAnswerOf(league: LeagueDto, reveal: LeagueRevealDto): readonly string[] {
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
