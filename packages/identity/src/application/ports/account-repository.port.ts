import type { Account } from '../../domain/entities/account.ts';

/** The accounts, with the identities of the devices merged into each. */
export interface AccountRepository {
  /** Keeps it from the first device merged into it, and adds the ones merged after. */
  save(account: Account): Promise<void>;
  /** The account an identity is of: its own identity, or that of a device merged into it. */
  findByIdentity(identity: string): Promise<Account | undefined>;
  /** Forgets the account of that identity, once the data of all its identities are deleted. */
  delete(identity: string): Promise<void>;
}
