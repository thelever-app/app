import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { notifyRoom } from './notify-room.ts';

/** How another context empties the rounds of the open rooms that have a dilemma deleted. */
export interface EmptyRoundsWith {
  execute(dilemmaIds: readonly string[]): Promise<void>;
}

/**
 * A dilemma is deleted: every lobby with it, or with a translation of it, in a round has that
 * round empty, and its players see it.
 */
export class EmptyRoundsWithUseCase implements EmptyRoundsWith {
  readonly #roomRepository: RoomRepository;
  readonly #notifier: PlayerNotifier;

  constructor(roomRepository: RoomRepository, notifier: PlayerNotifier) {
    this.#roomRepository = roomRepository;
    this.#notifier = notifier;
  }

  async execute(dilemmaIds: readonly string[]): Promise<void> {
    if (dilemmaIds.length === 0) return;
    for (const roomId of await this.#roomRepository.findIdsWithDilemmas(dilemmaIds)) {
      const room = await this.#roomRepository.findById(roomId);
      if (!room) continue;
      for (const dilemmaId of dilemmaIds) room.dropDilemma(dilemmaId);
      const events = room.pullEvents();
      if (events.length === 0) continue;
      await this.#roomRepository.save(room);
      await notifyRoom(room, events, this.#notifier);
    }
  }
}
