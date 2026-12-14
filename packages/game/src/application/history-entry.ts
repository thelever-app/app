import type { Game } from '../domain/entities/game.ts';
import type { Room } from '../domain/entities/room.ts';
import type { RankedPlayer } from '../domain/services/rank-by-points.ts';
import type { RoomVariant } from '../domain/vos/room-settings.vo.ts';
import type { DilemmaContent } from './ports/dilemma-catalog.port.ts';

/** A player of the ranking of a game of the history, as it ended. */
export interface HistoryRankedPlayer {
  /** The player in the room, an id that tells no one: it finds who deleted their data. */
  readonly playerId: string;
  /** Null once whoever was behind it deleted their data or withdrew the game consent. */
  readonly nickname: string | null;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  readonly position: number;
}

/** A dilemma of a game of the history, in the language it was played. */
export interface HistoryDilemma {
  readonly dilemmaId: string;
  readonly version: number;
  readonly text: string;
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
  /** The vote of the player; null if they gave none, as the person in the gap. */
  readonly vote: string | null;
  /** How many voted each option, only in a nominal room: never who voted what. */
  readonly split: readonly { readonly optionId: string; readonly count: number }[] | null;
}

/**
 * A game in the history of a player (glossary, «Historial»): what it showed them when it ended,
 * whole, since the room and its games are deleted a day after it closes.
 */
export interface HistoryEntry {
  readonly gameId: string;
  /** When its last round started. */
  readonly playedAt: Date;
  readonly variant: RoomVariant;
  readonly playerCount: number;
  /** The player in the room: their row of the ranking, which the history shows as theirs. */
  readonly playerId: string;
  readonly position: number;
  readonly ranking: readonly HistoryRankedPlayer[];
  readonly dilemmas: readonly HistoryDilemma[];
}

/**
 * The entry of the history of that player once the rounds are over, from the game, its room and
 * its dilemmas in the language they were played; null while they go on, in a stopped game, and for
 * whoever is not in its ranking.
 */
export function historyEntryOf(
  game: Game,
  room: Room,
  contents: readonly DilemmaContent[],
  ranking: readonly RankedPlayer[] | null,
  playerId: string,
): HistoryEntry | null {
  const own = ranking?.find((ranked) => ranked.playerId === playerId);
  const round = game.round;
  if (!ranking || !own || !round) return null;
  const nominal = game.settings.variant === 'nominal';
  const answers = game.answersOf(playerId);
  return {
    gameId: game.id,
    playedAt: round.startedAt,
    variant: game.settings.variant,
    playerCount: ranking.length,
    playerId,
    position: own.position,
    ranking: ranking.map(({ playerId: rankedId, position }) => {
      const player = room.players.find(({ id }) => id === rankedId);
      return {
        playerId: rankedId,
        nickname: player && !player.forgotten ? player.nickname : null,
        avatar: {
          face: player?.avatar.face ?? '',
          hair: player?.avatar.hair ?? '',
          color: player?.avatar.color ?? '',
        },
        position,
      };
    }),
    dilemmas: game.dilemmas.map(({ dilemmaId, version }, position) => {
      const content = contents.find((candidate) => candidate.dilemmaId === dilemmaId);
      const options = (content?.options ?? []).map(({ optionId, text }) => ({ optionId, text }));
      const votes = nominal ? game.revealOf(position).votes : [];
      return {
        dilemmaId,
        version,
        text: content?.text ?? '',
        options,
        vote: answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote ?? null,
        split: nominal
          ? options.map(({ optionId }) => ({
              optionId,
              count: votes.filter(({ vote }) => vote === optionId).length,
            }))
          : null,
      };
    }),
  };
}
