import type { GameStateDto } from '@thelever-app/protocol';

/**
 * A sent game as the screens it shares with a room read it: what a room says of its game, without
 * what only a room has (its code, its timer, who is connected, reactions, moving on together).
 */
export interface SentPlay extends Pick<
  GameStateDto,
  | 'playerId'
  | 'dilemmas'
  | 'answers'
  | 'players'
  | 'playersToPredict'
  | 'reports'
  | 'didNotVote'
  | 'ranking'
  | 'results'
> {
  readonly type: 'sent-game';
  /** The dilemma on screen, from 0: each member goes at their own pace. */
  readonly round: Pick<GameStateDto['round'], 'position'>;
  /** In a league, who has answered today shows, as in a nominal room. */
  readonly whoAnswered?: boolean;
}

/** What the screens shared by a room and a sent game read. */
export type PlayState = GameStateDto | SentPlay;

/** Whether the screen shows the game of a room, with everything only a room has. */
export function inRoom(game: PlayState): game is GameStateDto {
  return game.type === 'game-state';
}
