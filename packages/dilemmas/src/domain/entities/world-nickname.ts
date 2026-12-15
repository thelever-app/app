import { AvatarVO } from '@thelever-app/avatar';
import { WorldNicknameMissingError } from '../errors/world-nickname-missing.error.ts';

export interface WorldNicknameSnapshot {
  /** Its own, which the world ranking shows instead of the identity, to report it by. */
  readonly id: string;
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
}

/**
 * The world nickname of a player (glossary, «Apodo mundial»): the nickname and the avatar they
 * chose to show in the world ranking, one for the classic and the spicy one. Without it they show
 * as anonymous; the team may withdraw it.
 */
export class WorldNickname {
  readonly #id: string;
  readonly #identity: string;
  #nickname: string;
  #avatar: AvatarVO;

  private constructor(snapshot: WorldNicknameSnapshot) {
    this.#id = snapshot.id;
    this.#identity = snapshot.identity;
    this.#nickname = nicknameOf(snapshot.nickname);
    this.#avatar = avatarOf(snapshot.avatar);
  }

  static choose(snapshot: WorldNicknameSnapshot): WorldNickname {
    return new WorldNickname(snapshot);
  }

  static fromSnapshot(snapshot: WorldNicknameSnapshot): WorldNickname {
    return new WorldNickname(snapshot);
  }

  get id(): string {
    return this.#id;
  }

  get identity(): string {
    return this.#identity;
  }

  get nickname(): string {
    return this.#nickname;
  }

  get avatar(): AvatarVO {
    return this.#avatar;
  }

  change({
    nickname,
    avatar,
  }: {
    readonly nickname: string;
    readonly avatar: WorldNicknameSnapshot['avatar'];
  }): void {
    this.#nickname = nicknameOf(nickname);
    this.#avatar = avatarOf(avatar);
  }

  /** Whether it reads as that nickname, without counting case or accents, as a report names it. */
  reads(nickname: string): boolean {
    return folded(this.#nickname) === folded(nickname.trim());
  }

  /** The same nickname and avatar, of another identity: an account the device signs in to. */
  of(identity: string): WorldNickname {
    return new WorldNickname({ ...this.toSnapshot(), identity });
  }

  toSnapshot(): WorldNicknameSnapshot {
    return {
      id: this.#id,
      identity: this.#identity,
      nickname: this.#nickname,
      avatar: { face: this.#avatar.face, hair: this.#avatar.hair, color: this.#avatar.color },
    };
  }
}

function nicknameOf(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new WorldNicknameMissingError();
  return trimmed;
}

function avatarOf({ face, hair, color }: WorldNicknameSnapshot['avatar']): AvatarVO {
  return new AvatarVO(face, hair, color);
}

function folded(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
