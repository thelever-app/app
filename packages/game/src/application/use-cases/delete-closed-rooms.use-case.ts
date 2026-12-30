import type { Clock } from '../../domain/ports/clock.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';
import type { PlayedRooms } from '../ports/played-games.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { playedGameOf } from './played-games.ts';

export interface DeleteClosedRoomsOutput {
  /** The rooms it deleted, with their games. */
  readonly roomIds: readonly string[];
}

export interface DeleteClosedRoomsDependencies {
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly likes: DilemmaLikes;
  readonly playedRooms: PlayedRooms;
  readonly clock: Clock;
  /** Keeps who each identity was in the rooms it deletes. */
  readonly history?: HistoryRepository;
  /** Runs each room in a command of its own, so one that fails stays whole and does not undo the others. */
  readonly runCommand?: <T>(command: () => Promise<T>) => Promise<T>;
}

/**
 * Deletes every room closed almost a day ago with its games and everything that hangs from them: the
 * game data of every player (glossary, «Datos para jugar»). What does not hang from the room stays,
 * and what the group played goes to the played rooms in the same command, so it is taken once. A
 * room it cannot delete does not stop the others; it fails at the end, so the next run tries again.
 */
export class DeleteClosedRoomsUseCase {
  readonly #dependencies: DeleteClosedRoomsDependencies;

  constructor(dependencies: DeleteClosedRoomsDependencies) {
    this.#dependencies = dependencies;
  }

  async execute(): Promise<DeleteClosedRoomsOutput> {
    const { roomRepository, clock, runCommand = (command) => command() } = this.#dependencies;
    const now = clock.now();
    const roomIds: string[] = [];
    const errors: unknown[] = [];
    for (const roomId of await roomRepository.findIdsWithNobodyConnected()) {
      try {
        if (await runCommand(() => this.#deleteIfDue(roomId, now))) roomIds.push(roomId);
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, `${errors.length} closed rooms could not be deleted`);
    }
    return { roomIds };
  }

  /** The room first: if it changed since it was read, it stays with its games for the next run. */
  async #deleteIfDue(roomId: string, now: Date): Promise<boolean> {
    const { roomRepository, gameRepository, likes, playedRooms, history } = this.#dependencies;
    const room = await roomRepository.findById(roomId);
    if (!room?.isDueForDeletionAt(now)) return false;
    const played = [];
    for (const gameId of await gameRepository.idsOfRoom(roomId)) {
      const game = await gameRepository.findById(gameId);
      const view = game && (await playedGameOf(room, game, likes));
      if (view) played.push(view);
    }
    await history?.recordPlayers(
      room.players.flatMap((player) =>
        player.forgotten ? [] : [{ identity: player.identity, playerId: player.id }],
      ),
    );
    if (!(await roomRepository.delete(room))) return false;
    await gameRepository.deleteOfRoom(roomId);
    // In the order they were played, which the ids of the games do not tell.
    played.sort((one, other) => one.startedAt.getTime() - other.startedAt.getTime());
    if (played.length > 0) await playedRooms.record(played);
    return true;
  }
}
