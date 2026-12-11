import { GameNotEndedError } from '../../domain/errors/game-not-ended.error.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findCurrentGame } from './find-current-game.ts';
import { notifyRoom } from './notify-room.ts';

export interface StartRematchInput {
  readonly roomId: string;
  /** The host, who launches the rematch once the game has ended. */
  readonly playerId: string;
}

/**
 * Once the game has ended, the host takes everyone still in the room to the lobby of a new game
 * with the same settings, which never plays the dilemmas the room already played. Who left does
 * not go on to it: the history records who they were, for the games of the room they played.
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
    const { room, game } = await findCurrentGame(
      this.#roomRepository,
      this.#gameRepository,
      roomId,
    );
    if (game.stage.kind !== 'ended') throw new GameNotEndedError(game.id);
    const leaving = room.players.filter(({ id, forgotten }) => room.hasLeft(id) && !forgotten);

    room.startRematch(
      playerId,
      game.dilemmas.map(({ dilemmaId }) => dilemmaId),
    );
    await this.#history?.recordPlayers(
      leaving.map(({ identity, id }) => ({ identity, playerId: id })),
    );
    const events = room.pullEvents();
    await this.#roomRepository.save(room);

    await notifyRoom(room, events, this.#notifier);
  }
}
