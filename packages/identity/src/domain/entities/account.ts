export interface MergedIdentity {
  readonly identity: string;
  readonly mergedAt: Date;
}

export interface AccountSnapshot {
  /** The identity of the account: the uid its email signs in to. */
  readonly identity: string;
  /** The identities of the devices merged into it, oldest first. */
  readonly merged: readonly MergedIdentity[];
}

/**
 * An account, as Identity keeps it: its email stays with the authentication provider. What
 * Identity keeps is which identities are of its holder: its own, and those of each device that
 * signed in to it with data of its own, which moved to the account. What stayed under them is
 * still of the holder, so deleting and downloading the data go through all of them.
 */
export class Account {
  readonly #identity: string;
  readonly #merged: MergedIdentity[];

  private constructor(snapshot: AccountSnapshot) {
    this.#identity = snapshot.identity;
    this.#merged = [...snapshot.merged];
  }

  static open(identity: string): Account {
    return new Account({ identity, merged: [] });
  }

  static fromSnapshot(snapshot: AccountSnapshot): Account {
    return new Account(snapshot);
  }

  get identity(): string {
    return this.#identity;
  }

  /** Its own identity first, then those merged into it. */
  get identities(): readonly string[] {
    return [this.#identity, ...this.#merged.map(({ identity }) => identity)];
  }

  hasMerged(identity: string): boolean {
    return this.#merged.some((merged) => merged.identity === identity);
  }

  /** A device signed in to it: merging it again, or its own identity, changes nothing. */
  merge(identity: string, now: Date): void {
    if (identity === this.#identity || this.hasMerged(identity)) return;
    this.#merged.push({ identity, mergedAt: now });
  }

  toSnapshot(): AccountSnapshot {
    return { identity: this.#identity, merged: [...this.#merged] };
  }
}
