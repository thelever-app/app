import type { DomainEvent } from '../../domain/events/domain-event.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findRoom } from './find-room.ts';
import { notifyGame } from './notify-game.ts';
import { recordEndIfJustEnded } from './record-usage.ts';
import { stopWaitingForDisconnected } from './stop-waiting-for-disconnected.ts';

export interface DisconnectConnectionsInput {
  readonly roomId: string;
  /** Connections of the room nobody will close, such as those of an instance of the server that died. */
  readonly connections: readonly { readonly playerId: string; readonly connectionId: string }[];
  /** When they closed: for an instance that died, when it was last seen alive. */
  readonly at: Date;
}

/**
 * Closes some connections of a room at once; whoever is left without any open is seen disconnected
 * by the other players of the room, and the game stops waiting for them as when a player
 * disconnects.
 */
export class DisconnectConnectionsUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #clock: Clock;
  readonly #usage: Usage;
  readonly #randomness: Randomness;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    notifier: PlayerNotifier,
    clock: Clock,
    usage: Usage,
    randomness: Randomness,
  ) {
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#notifier = notifier;
    this.#clock = clock;
    this.#usage = usage;
    this.#randomness = randomness;
  }

  async execute({ roomId, connections, at }: DisconnectConnectionsInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);

    const disconnections: { readonly playerIds: readonly string[]; readonly event: DomainEvent }[] =
      [];
    for (const { playerId, connectionId } of connections) {
      room.disconnect(playerId, connectionId, at);
      const otherPlayerIds = room.players.map(({ id }) => id).filter((id) => id !== playerId);
      for (const event of room.pullEvents()) {
        disconnections.push({ playerIds: otherPlayerIds, event });
      }
    }
    // A player may have left the room, or been expelled, since their connections were looked up.
    const disconnectedIds = room.players
      .map(({ id }) => id)
      .filter((id) => connections.some(({ playerId }) => playerId === id) && !room.isConnected(id));
    const gameId = room.currentGameId;
    const game = gameId ? await this.#gameRepository.findById(gameId) : undefined;
    const stageBefore = game?.stage.kind;
    // The game goes on now, even if the connections closed a while ago.
    if (game && disconnectedIds.length > 0) {
      stopWaitingForDisconnected(
        { room, game },
        disconnectedIds,
        this.#clock.now(),
        this.#randomness,
      );
    }
    const roomEvents = room.pullEvents();
    const gameEvents = game?.pullEvents() ?? [];
    await this.#roomRepository.save(room);
    if (game && gameEvents.length > 0) await this.#gameRepository.save(game);
    if (game && stageBefore) await recordEndIfJustEnded(this.#usage, room, game, stageBefore);

    // The connections are already closed: a player who cannot be reached must not undo it.
    await Promise.allSettled(
      disconnections.map(({ playerIds, event }) => this.#notifier.notify(playerIds, event)),
    );
    if (game) {
      await notifyGame(
        { room, game },
        { roomEvents, gameEvents },
        this.#notifier,
        ...disconnectedIds,
      );
    }
  }
}
