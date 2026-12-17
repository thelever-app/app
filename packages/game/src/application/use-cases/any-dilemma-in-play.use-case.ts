import type { Clock } from '../../domain/ports/clock.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';

/** How another context asks whether a game still reads any of those dilemmas. */
export interface AnyDilemmaInPlay {
  execute(dilemmaIds: readonly string[]): Promise<boolean>;
}

/**
 * Whether the game in progress, or the last game, of an open room plays any of those dilemmas: its
 * players read them from the catalog while the room is open, so none of them can go.
 */
export class AnyDilemmaInPlayUseCase implements AnyDilemmaInPlay {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #clock: Clock;

  constructor(roomRepository: RoomRepository, gameRepository: GameRepository, clock: Clock) {
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#clock = clock;
  }

  async execute(dilemmaIds: readonly string[]): Promise<boolean> {
    if (dilemmaIds.length === 0) return false;
    const now = this.#clock.now();
    for (const gameId of await this.#gameRepository.idsPlaying(dilemmaIds)) {
      const game = await this.#gameRepository.findById(gameId);
      const room = game && (await this.#roomRepository.findById(game.roomId));
      if (room?.currentGameId === gameId && room.isOpenAt(now)) return true;
    }
    return false;
  }
}
