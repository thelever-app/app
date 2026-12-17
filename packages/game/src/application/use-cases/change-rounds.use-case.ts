import type { RoundChange } from '../../domain/entities/room.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findRoom } from './find-room.ts';
import { notifyRoom } from './notify-room.ts';

export interface ChangeRoundsInput {
  readonly roomId: string;
  readonly playerId: string;
  /** Every round, in order. */
  readonly rounds: readonly RoundChange[];
}

/** Any player changes the rounds of the room in the lobby; everyone sees the new ones. */
export class ChangeRoundsUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #notifier: PlayerNotifier;

  constructor(roomRepository: RoomRepository, notifier: PlayerNotifier) {
    this.#roomRepository = roomRepository;
    this.#notifier = notifier;
  }

  async execute({ roomId, playerId, rounds }: ChangeRoundsInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);

    room.changeRounds(playerId, rounds);
    const events = room.pullEvents();
    await this.#roomRepository.save(room);
    await notifyRoom(room, events, this.#notifier);
  }
}
