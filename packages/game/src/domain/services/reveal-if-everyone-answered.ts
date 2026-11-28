import type { Game } from '../entities/game.ts';
import type { Room } from '../entities/room.ts';

/**
 * The game knows who answered and who left; the room, who is connected, whom nobody has to
 * predict. Once every player who has not left has answered the dilemma of the round, connected or
 * not, it is revealed.
 */
export function revealIfEveryoneAnswered(room: Room, game: Game, at: Date): void {
  game.revealIfEveryoneAnswered(room.connectedPlayerIds, at);
}
