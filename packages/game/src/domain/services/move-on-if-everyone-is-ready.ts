import type { Game } from '../entities/game.ts';
import type { Room } from '../entities/room.ts';
import type { Randomness } from '../ports/randomness.port.ts';
import { keepSomeoneInTheGap } from './keep-someone-in-the-gap.ts';

/**
 * The game knows who is ready to move on and who left; the room, who is connected. Once every
 * connected player who has not left is ready, everyone moves on, to a round with someone in its gap.
 */
export function moveOnIfEveryoneIsReady(
  room: Room,
  game: Game,
  at: Date,
  randomness: Randomness,
): void {
  if (game.moveOnIfEveryoneIsReady(room.connectedPlayerIds, at)) {
    keepSomeoneInTheGap(room, game, randomness);
  }
}
