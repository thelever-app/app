import { WorldNickname, type WorldNicknameSnapshot } from '../../domain/entities/world-nickname.ts';
import type { WorldNicknameRepository } from '../../application/ports/world-nickname-repository.port.ts';

export class InMemoryWorldNicknameRepository implements WorldNicknameRepository {
  readonly #nicknames = new Map<string, WorldNicknameSnapshot>();

  async save(nickname: WorldNickname): Promise<void> {
    this.#nicknames.set(nickname.identity, nickname.toSnapshot());
  }

  async findOf(identity: string): Promise<WorldNickname | undefined> {
    const snapshot = this.#nicknames.get(identity);
    return snapshot && WorldNickname.fromSnapshot(snapshot);
  }

  async findById(id: string): Promise<WorldNickname | undefined> {
    const snapshot = [...this.#nicknames.values()].find((each) => each.id === id);
    return snapshot && WorldNickname.fromSnapshot(snapshot);
  }

  async findOfEach(identities: readonly string[]): Promise<ReadonlyMap<string, WorldNickname>> {
    const found = new Map<string, WorldNickname>();
    for (const identity of identities) {
      const snapshot = this.#nicknames.get(identity);
      if (snapshot) found.set(identity, WorldNickname.fromSnapshot(snapshot));
    }
    return found;
  }

  async forgetOf(identity: string): Promise<void> {
    this.#nicknames.delete(identity);
  }
}
