import type { Game } from '../../domain/entities/game.ts';
import type { League } from '../../domain/entities/league.ts';
import type { LeagueDay } from '../../domain/entities/league-day.ts';
import type { Room } from '../../domain/entities/room.ts';
import type { SentGame } from '../../domain/entities/sent-game.ts';
import type { AnswerProps } from '../../domain/vos/answer.vo.ts';
import type { DidNotVoteReason } from '../../domain/entities/game.ts';
import type {
  AnswerOfPlayedGame,
  DilemmaOfPlayedGame,
  PlayedGame,
  PlayerOfPlayedGame,
} from '../played-game.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';

/**
 * A game of a room as it was played, or null if it revealed nothing or did not keep when it
 * started. The likes are those its players gave to its dilemmas from when it started until the
 * room closed: a like is kept apart from the game, by who gave it.
 */
export async function playedGameOf(
  room: Room,
  game: Game,
  likes: DilemmaLikes,
): Promise<(PlayedGame & { readonly startedAt: Date }) | null> {
  const { startedAt, settings } = game;
  const dilemmas = game.dilemmas.flatMap((dilemma, position) => {
    const revealedBy = game.revealedByOf(dilemma.dilemmaId);
    return revealedBy === null ? [] : [{ dilemma, position, revealedBy }];
  });
  if (startedAt === null || dilemmas.length === 0) return null;

  const players = game.playerIds.map((playerId): PlayerOfPlayedGame => {
    const who = room.whoWas(playerId);
    return {
      playerId,
      identity: who?.identity ?? null,
      underEighteen: who?.underEighteen ?? false,
    };
  });
  const until = room.closesAt;
  const given = await likesOf(players, likes, (at) => at >= startedAt && !(until && at > until));
  const reactions = game.reactions();
  return {
    startedAt,
    variant: settings.variant,
    ambience: settings.ambience,
    dilemmaLanguage: settings.dilemmaLanguage,
    timePerDilemmaSeconds: settings.timePerDilemmaSeconds,
    players,
    dilemmas: dilemmas.map(({ dilemma, position, revealedBy }): DilemmaOfPlayedGame => {
      const { dilemmaId, version, optionIds, origin } = dilemma;
      return {
        dilemmaId,
        version,
        optionIds,
        position,
        origin,
        private: dilemma.private,
        personInTheGap: game.personInTheGap(dilemmaId),
        revealedBy,
        timeSpentMs: game.timeSpentOn(dilemmaId),
        answers: answersIn(dilemmaId, players, {
          answersOf: (playerId) => game.answersOf(playerId),
          didNotVoteOf: (playerId) => game.didNotVoteOf(playerId),
        }),
        reactions: reactions
          .filter((reaction) => reaction.dilemmaId === dilemmaId)
          .map(({ playerId, aboutId, emoji, seal }) => ({ playerId, aboutId, emoji, seal })),
        likes: given.flatMap(({ playerId, like }) =>
          like.dilemmaId === dilemmaId && like.version === version
            ? [{ playerId, seal: like.seal }]
            : [],
        ),
      };
    }),
  };
}

/** A sent game as it was played, once closed: every dilemma of it, by who claimed a nickname. */
export function playedSentGameOf(game: SentGame, at: Date): PlayedGame & { readonly sentAt: Date } {
  const { play, ambience } = game.settings;
  const claimed = game.members.filter(({ identity }) => identity !== null);
  const players = game.members.map(({ id, identity }): PlayerOfPlayedGame => ({
    playerId: id,
    identity,
    underEighteen: game.answersOf(id).some(({ seal }) => seal.underEighteen),
  }));
  return {
    sentAt: game.createdAt,
    variant: game.variant,
    ambience,
    dilemmaLanguage: play.dilemmaLanguage,
    timePerDilemmaSeconds: null,
    players,
    dilemmas: game.dilemmas.map(({ dilemmaId, version, optionIds }, position) => {
      const round = play.rounds[position];
      return {
        dilemmaId,
        version,
        optionIds,
        position,
        origin: round?.origin ?? 'random',
        private: round?.origin === 'specific' && round.dilemma.private,
        personInTheGap: game.personInTheGap(dilemmaId),
        revealedBy: null,
        timeSpentMs: null,
        answers: answersIn(
          dilemmaId,
          claimed.map(({ id }) => ({ playerId: id })),
          {
            answersOf: (memberId) => game.answersOf(memberId),
            didNotVoteOf: (memberId) => game.didNotVoteOf(memberId, at),
          },
        ),
        reactions: [],
        likes: [],
      };
    }),
  };
}

/**
 * A closed day of a league as it was played, by who voted it or was waited for. Nobody is behind
 * who is no longer in the league.
 */
export function playedLeagueDayOf(
  league: League,
  day: LeagueDay,
): PlayedGame & { readonly day: string } {
  const { dilemma, answers, didNotAnswer } = day.toSnapshot();
  const members = new Map(league.members.map(({ id, identity }) => [id, identity]));
  return {
    day: day.day,
    variant: 'nominal',
    ambience: day.ambience,
    dilemmaLanguage: null,
    timePerDilemmaSeconds: null,
    players: [...answers.map(({ memberId }) => memberId), ...didNotAnswer].map((playerId) => ({
      playerId,
      identity: members.get(playerId) ?? null,
      underEighteen: false,
    })),
    dilemmas: [
      {
        ...dilemma,
        position: 0,
        origin: 'daily',
        private: false,
        personInTheGap: null,
        revealedBy: null,
        timeSpentMs: null,
        answers: [
          ...answers.map(({ memberId, vote, votePredictions }) => ({
            ...NOTHING_DONE,
            playerId: memberId,
            vote,
            votePredictions,
          })),
          ...didNotAnswer.map((playerId) => ({
            ...NOTHING_DONE,
            playerId,
            didNotVote: 'not-answered' as const,
          })),
        ],
        reactions: [],
        likes: [],
      },
    ],
  };
}

const NOTHING_DONE: Omit<AnswerOfPlayedGame, 'playerId'> = {
  vote: null,
  didNotVote: null,
  votePredictions: [],
  distributionPrediction: null,
  optionOrder: null,
  responseTimeMs: null,
  language: null,
  seal: null,
};

/** What a player answered and did not vote in each dilemma, as the game tells it. */
interface WhatPlayersDid {
  answersOf(playerId: string): readonly ({ readonly dilemmaId: string } & AnswerProps)[];
  didNotVoteOf(
    playerId: string,
  ): readonly { readonly dilemmaId: string; readonly reason: DidNotVoteReason }[];
}

function answersIn(
  dilemmaId: string,
  players: readonly { readonly playerId: string }[],
  did: WhatPlayersDid,
): readonly AnswerOfPlayedGame[] {
  const inIt = <T extends { readonly dilemmaId: string }>(entries: readonly T[]) =>
    entries.find((entry) => entry.dilemmaId === dilemmaId);
  return players.flatMap(({ playerId }): AnswerOfPlayedGame[] => {
    const answer = inIt(did.answersOf(playerId));
    const reason = inIt(did.didNotVoteOf(playerId))?.reason;
    if (!answer) {
      return reason ? [{ ...NOTHING_DONE, playerId, didNotVote: reason }] : [];
    }
    const { vote, votePredictions, distributionPrediction, optionOrder, responseTimeMs } = answer;
    return [
      {
        playerId,
        vote,
        didNotVote: null,
        votePredictions,
        distributionPrediction,
        optionOrder,
        responseTimeMs,
        language: answer.language,
        seal: answer.seal,
      },
    ];
  });
}

async function likesOf(
  players: readonly PlayerOfPlayedGame[],
  likes: DilemmaLikes,
  givenThen: (at: Date) => boolean,
) {
  const given = [];
  for (const { playerId, identity } of players) {
    if (identity === null) continue;
    for (const like of await likes.likesOf(identity)) {
      if (like.givenIn === 'game' && givenThen(like.at)) given.push({ playerId, like });
    }
  }
  return given;
}
