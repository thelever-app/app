import { GameNotEndedError } from '../../domain/errors/game-not-ended.error.ts';
import { GameNotFoundError } from '../errors/game-not-found.error.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findRoom } from './find-room.ts';
import { notifyRoom } from './notify-room.ts';

export interface StartRematchInput {
  readonly roomId: string;
  /** Any player of the room, who launches the rematch once the game has ended. */
  readonly playerId: string;
}

/**
 * Once the game has ended, any player takes everyone still in the room to the lobby of a new game
 * with the same settings and host, which never plays the dilemmas the room already played; a host
 * still away hands the role over there. Who left does not go on to it: the history records who
 * they were, for the games of the room they played. A rematch already started is not started
 * again: two who start it at once start one.
 */
export class StartRematchUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #history: HistoryRepository | undefined;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    notifier: PlayerNotifier,
    history?: HistoryRepository,
  ) {
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#notifier = notifier;
    this.#history = history;
  }

  async execute({ roomId, playerId }: StartRematchInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);
    const gameId = room.currentGameId;
    if (gameId === null) return;
    const game = await this.#gameRepository.findById(gameId);
    if (!game) throw new GameNotFoundError(gameId);
    if (game.stage.kind !== 'ended') throw new GameNotEndedError(game.id);
    const leaving = room.players.filter(({ id, forgotten }) => room.hasLeft(id) && !forgotten);

    room.startRematch(playerId, {
      dilemmaIds: game.dilemmas.map(({ dilemmaId }) => dilemmaId),
      playerIds: game.playerIds,
    });
    await this.#history?.recordPlayers(
      leaving.map(({ identity, id }) => ({ identity, playerId: id })),
    );
    const events = room.pullEvents();
    await this.#roomRepository.save(room);

    await notifyRoom(room, events, this.#notifier);
  }
}
