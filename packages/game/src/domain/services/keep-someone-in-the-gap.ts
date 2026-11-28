import type { Game } from '../entities/game.ts';
import type { Room } from '../entities/room.ts';
import type { Randomness } from '../ports/randomness.port.ts';

/**
 * The game knows who has the gap of each round; the room, who is connected. A round that starts
 * gives its gap to someone connected when its person is away.
 */
export function keepSomeoneInTheGap(room: Room, game: Game, randomness: Randomness): void {
  game.keepSomeoneInTheGap(room.connectedPlayerIds, randomness);
}
