import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { handOverHostIfAway } from '../../domain/services/host-handover.ts';
import { moveOnIfEveryoneIsReady } from '../../domain/services/move-on-if-everyone-is-ready.ts';
import { revealIfEveryoneAnswered } from '../../domain/services/reveal-if-everyone-answered.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findRoom } from './find-room.ts';
import { notifyGame } from './notify-game.ts';
import { recordEndIfJustEnded } from './record-usage.ts';
import type { Usage } from '../ports/usage.port.ts';

export interface DisconnectPlayerInput {
  readonly roomId: string;
  readonly playerId: string;
  /** The connection that closed, as ConnectPlayerUseCase returned it. */
  readonly connectionId: string;
}

/**
 * A connection of a player closes; if it was the last one they had open, the others see them
 * disconnected, and the game stops waiting for them to answer or to be ready to move on. A host who
 * disconnects when the game needs one loses the role.
 */
export class DisconnectPlayerUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #clock: Clock;
  readonly #randomness: Randomness;
  readonly #usage: Usage;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    notifier: PlayerNotifier,
    clock: Clock,
    usage: Usage,
    randomness: Randomness,
  ) {
    this.#randomness = randomness;
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#notifier = notifier;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ roomId, playerId, connectionId }: DisconnectPlayerInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);

    // Saved even without an event: a connection that closes while another one stays open must not come back.
    room.disconnect(playerId, connectionId, this.#clock.now());
    const gameId = room.currentGameId;
    const game = gameId ? await this.#gameRepository.findById(gameId) : undefined;
    const stageBefore = game?.stage.kind;
    // Neither the round nor its reveal waits for who disconnects; past its time, the round is
    // revealed by time.
    const notRevealedByTime =
      game?.playerIds.includes(playerId) && !game.runOutRound(this.#clock.now());
    if (game && notRevealedByTime) revealIfEveryoneAnswered(room, game, this.#clock.now());
    // Before moving on: the next round needs a host who can reveal it early.
    if (game) handOverHostIfAway(room, game);
    if (game && notRevealedByTime) {
      moveOnIfEveryoneIsReady(room, game, this.#clock.now(), this.#randomness);
    }
    const roomEvents = room.pullEvents();
    const gameEvents = game?.pullEvents() ?? [];
    await this.#roomRepository.save(room);
    if (game && gameEvents.length > 0) await this.#gameRepository.save(game);
    if (game && stageBefore) await recordEndIfJustEnded(this.#usage, room, game, stageBefore);

    if (game) {
      await notifyGame({ room, game }, { roomEvents, gameEvents }, this.#notifier, playerId);
      return;
    }
    const otherPlayerIds = room.players.map(({ id }) => id).filter((id) => id !== playerId);
    await Promise.allSettled(
      roomEvents.map((event) => this.#notifier.notify(otherPlayerIds, event)),
    );
  }
}
