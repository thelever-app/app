import type { AccountRepository } from '../../application/ports/account-repository.port.ts';
import { Account, type AccountSnapshot } from '../../domain/entities/account.ts';

/** Keeps the snapshots by the identity of each account. */
export class InMemoryAccountRepository implements AccountRepository {
  readonly #snapshots = new Map<string, AccountSnapshot>();

  async save(account: Account): Promise<void> {
    const snapshot = account.toSnapshot();
    if (snapshot.merged.length > 0) this.#snapshots.set(account.identity, snapshot);
  }

  async findByIdentity(identity: string): Promise<Account | undefined> {
    const snapshot = this.#snapshotOf(identity);
    return snapshot && Account.fromSnapshot(snapshot);
  }

  async delete(identity: string): Promise<void> {
    const snapshot = this.#snapshotOf(identity);
    if (snapshot) this.#snapshots.delete(snapshot.identity);
  }

  #snapshotOf(identity: string): AccountSnapshot | undefined {
    return [...this.#snapshots.values()].find(
      (snapshot) =>
        snapshot.identity === identity ||
        snapshot.merged.some((merged) => merged.identity === identity),
    );
  }
}
