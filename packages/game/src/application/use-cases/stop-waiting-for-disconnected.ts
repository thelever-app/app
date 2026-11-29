import type { Game } from '../../domain/entities/game.ts';
import type { Room } from '../../domain/entities/room.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { handOverHostIfAway } from '../../domain/services/host-handover.ts';
import { moveOnIfEveryoneIsReady } from '../../domain/services/move-on-if-everyone-is-ready.ts';
import { revealIfEveryoneAnswered } from '../../domain/services/reveal-if-everyone-answered.ts';

/**
 * What the game does once those players are left without any connection open. The round waits for
 * them to answer, unless its time is over and it is revealed by time; the reveal and the results
 * do not wait for them to be ready to move on. A host away when the game needs one loses the role.
 */
export function stopWaitingForDisconnected(
  { room, game }: { readonly room: Room; readonly game: Game },
  playerIds: readonly string[],
  at: Date,
  randomness: Randomness,
): void {
  const notRevealedByTime =
    playerIds.some((playerId) => game.playerIds.includes(playerId)) && !game.runOutRound(at);
  if (notRevealedByTime) revealIfEveryoneAnswered(room, game, at);
  // Before moving on: the next round needs a host who can reveal it early.
  handOverHostIfAway(room, game);
  if (notRevealedByTime) moveOnIfEveryoneIsReady(room, game, at, randomness);
}
