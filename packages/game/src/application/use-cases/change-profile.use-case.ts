import { AvatarVO } from '../../domain/vos/avatar.vo.ts';
import { NicknameVO } from '../../domain/vos/nickname.vo.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findRoom } from './find-room.ts';
import { notifyRoom } from './notify-room.ts';

export interface ChangeProfileInput {
  readonly roomId: string;
  readonly playerId: string;
  readonly nickname: string;
  readonly face: string;
  readonly hair: string;
  readonly color: string;
}

/**
 * In the lobby, a player changes their nickname and their avatar at once, so that nobody has both
 * the nickname and the avatar of another player; everyone sees them.
 */
export class ChangeProfileUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #notifier: PlayerNotifier;

  constructor(roomRepository: RoomRepository, notifier: PlayerNotifier) {
    this.#roomRepository = roomRepository;
    this.#notifier = notifier;
  }

  async execute({
    roomId,
    playerId,
    nickname,
    face,
    hair,
    color,
  }: ChangeProfileInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);

    room.changeProfile(playerId, new NicknameVO(nickname), new AvatarVO(face, hair, color));
    const events = room.pullEvents();
    await this.#roomRepository.save(room);
    await notifyRoom(room, events, this.#notifier);
  }
}
