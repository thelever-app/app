import { InvalidEntryError } from '../errors/invalid-entry.error.ts';
import type { FilterReason } from '../vos/filter-verdict.vo.ts';
import { isLanguage, type Language } from '../vos/language.vo.ts';
import type { ReviewPurpose } from '../vos/review-purpose.vo.ts';

export interface FilterFlagSnapshot {
  readonly id: string;
  readonly dilemmaId: string;
  /** The version the filter found doubtful: a later edit is another version. */
  readonly version: number;
  /** What it waits for a person for. */
  readonly purpose: ReviewPurpose;
  /** Why the filter did not approve it; none in one it approved that a person always reviews. */
  readonly reasons: readonly FilterReason[];
  /** The language its creator wrote it in, which the email of the decision is written in. */
  readonly language: Language;
  /**
   * Who created it, whom the decision goes to. Null once their data are deleted: the issue stays,
   * without them.
   */
  readonly identity: string | null;
  readonly flaggedAt: Date;
}

/**
 * A version of a dilemma of a player that waits for a person of the curation team to approve it or
 * reject it: the automatic filter found it doubtful, or it is about someone in the group and its
 * creator wants it in the catalog.
 */
export class FilterFlag {
  readonly #snapshot: FilterFlagSnapshot;

  private constructor(snapshot: FilterFlagSnapshot) {
    this.#snapshot = { ...snapshot, reasons: [...snapshot.reasons] };
  }

  static receive(flag: FilterFlagSnapshot): FilterFlag {
    if (!isLanguage(flag.language)) throw new InvalidEntryError('language', flag.language);
    return new FilterFlag(flag);
  }

  static fromSnapshot(snapshot: FilterFlagSnapshot): FilterFlag {
    return new FilterFlag(snapshot);
  }

  get id(): string {
    return this.#snapshot.id;
  }

  get dilemmaId(): string {
    return this.#snapshot.dilemmaId;
  }

  get version(): number {
    return this.#snapshot.version;
  }

  get purpose(): ReviewPurpose {
    return this.#snapshot.purpose;
  }

  get identity(): string | null {
    return this.#snapshot.identity;
  }

  /** A device that created it signs in to an account: the dilemma is of the account. */
  relinked(from: string, into: string): FilterFlag {
    return this.#snapshot.identity === from
      ? new FilterFlag({ ...this.#snapshot, identity: into })
      : this;
  }

  unlinked(identity: string): FilterFlag {
    return this.#snapshot.identity === identity
      ? new FilterFlag({ ...this.#snapshot, identity: null })
      : this;
  }

  toSnapshot(): FilterFlagSnapshot {
    return { ...this.#snapshot, reasons: [...this.#snapshot.reasons] };
  }
}
