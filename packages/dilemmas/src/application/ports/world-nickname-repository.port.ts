import type { WorldNickname } from '../../domain/entities/world-nickname.ts';

export interface WorldNicknameRepository {
  save(nickname: WorldNickname): Promise<void>;
  /** The world nickname of that identity, if it chose one. */
  findOf(identity: string): Promise<WorldNickname | undefined>;
  findById(id: string): Promise<WorldNickname | undefined>;
  /** The world nicknames of those identities that chose one, by identity. */
  findOfEach(identities: readonly string[]): Promise<ReadonlyMap<string, WorldNickname>>;
  forgetOf(identity: string): Promise<void>;
}
