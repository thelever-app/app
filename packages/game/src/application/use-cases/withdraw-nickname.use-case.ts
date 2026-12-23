import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { notifyRoom } from './notify-room.ts';

export interface WithdrawNicknameInput {
  /** Who goes by the nickname. */
  readonly identity: string;
  readonly nickname: string;
}

/** How another context withdraws a nickname from the rooms and the sent games. */
export interface WithdrawNickname {
  execute(input: WithdrawNicknameInput): Promise<void>;
}

/**
 * Moderation withdrew a nickname: in every room where that player goes by it, they take the
 * generic nickname of the room, and everyone there sees it. So do they in the sent games, where the
 * nickname of a room may have gone.
 */
export class WithdrawNicknameUseCase implements WithdrawNickname {
  readonly #roomRepository: RoomRepository;
  readonly #sentGameRepository: SentGameRepository;
  readonly #notifier: PlayerNotifier;

  constructor(
    roomRepository: RoomRepository,
    sentGameRepository: SentGameRepository,
    notifier: PlayerNotifier,
  ) {
    this.#roomRepository = roomRepository;
    this.#sentGameRepository = sentGameRepository;
    this.#notifier = notifier;
  }

  async execute({ identity, nickname }: WithdrawNicknameInput): Promise<void> {
    // Also the rooms that expelled them, which would let them back in by it.
    for (const roomId of await this.#roomRepository.findIdsTiedTo(identity)) {
      const room = await this.#roomRepository.findById(roomId);
      if (!room?.withdrawNickname(identity, nickname)) continue;
      const events = room.pullEvents();
      await this.#roomRepository.save(room);
      await notifyRoom(room, events, this.#notifier);
    }
    for (const sentGameId of await this.#sentGameRepository.findIdsWith(identity)) {
      const game = await this.#sentGameRepository.findById(sentGameId);
      if (!game?.withdrawNickname(identity, nickname)) continue;
      await this.#sentGameRepository.save(game);
    }
  }
}
