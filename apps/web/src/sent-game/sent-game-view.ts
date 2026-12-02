import type { GameStateDto, SentGameDto } from '@thelever-app/protocol';
import type { SentPlay } from '../game/play-state.ts';

/** A sent game the device claimed a member of. */
export type ClaimedSentGame = SentGameDto & { readonly you: NonNullable<SentGameDto['you']> };

/** A reveal of a sent game, as the screen of a room reads it. */
export type SentReveal = NonNullable<GameStateDto['reveal']>;

/**
 * The sent game as the screens it shares with a room read it, at the dilemma on screen: the members
 * are its players, all of them there and none gone; in an anonymous game nobody is told who
 * answered, as in an anonymous room.
 */
export function sentPlayOf(game: ClaimedSentGame, position: number): SentPlay {
  const { you, result } = game;
  const anonymous = game.settings.variant === 'anonymous';
  return {
    type: 'sent-game',
    playerId: you.memberId,
    round: { position },
    dilemmas: you.dilemmas.map(({ dilemmaId, text, options, category, personInTheGap }) => ({
      dilemmaId,
      text,
      options,
      category,
      personInTheGap,
    })),
    answers: you.answers,
    players: game.members.map(({ memberId, nickname, avatar }) => ({
      playerId: memberId,
      nickname,
      avatar,
      answered: anonymous ? null : false,
      connected: true,
      left: false,
    })),
    playersToPredict: you.dilemmas[position]?.playersToPredict ?? [],
    reports: you.reports,
    didNotVote: result?.didNotVote ?? [],
    ranking: result?.ranking ?? null,
    results: result && {
      titles: result.titles,
      knownBestBy: result.knownBestBy,
      mostDivisiveDilemma: result.mostDivisiveDilemma,
      mostUnanimousDilemma: result.mostUnanimousDilemma,
    },
  };
}

/** The reveal of the dilemma at that position, as the screen of a room reads it: without reactions. */
export function sentRevealOf(game: ClaimedSentGame, position: number): SentReveal | undefined {
  const reveal = game.result?.reveals[position];
  return (
    reveal && {
      ...reveal,
      dilemmaReactions: [],
      voteReactions: [],
      yourReactions: { dilemma: null, votes: [] },
    }
  );
}

/** Whether the device claimed a member of the sent game. */
export function isClaimed(game: SentGameDto): game is ClaimedSentGame {
  return game.you !== null;
}

/** The members still to finish, the sender first, as the list of who is missing shows them. */
export function missingOf(game: SentGameDto): SentGameDto['members'] {
  return game.members.filter(({ finished }) => !finished);
}
