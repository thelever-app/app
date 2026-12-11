import { Account, type AccountRepository } from '@thelever-app/identity';
import type { Kysely } from 'kysely';
import type { IdentityTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** Each account, as the identities of the devices merged into it. */
export class PostgresAccountRepository implements AccountRepository {
  readonly #db: Kysely<IdentityTables>;

  constructor(db: Kysely<IdentityTables>) {
    this.#db = db;
  }

  /** A device once merged stays so: saving adds the ones merged since, and removes none. */
  async save(account: Account): Promise<void> {
    const { identity, merged } = account.toSnapshot();
    if (merged.length === 0) return;
    await this.#reader()
      .insertInto('account_identities')
      .values(
        merged.map((device) => ({
          identity: device.identity,
          account: identity,
          merged_at: device.mergedAt,
        })),
      )
      .onConflict((conflict) => conflict.column('identity').doNothing())
      .execute();
  }

  async findByIdentity(identity: string): Promise<Account | undefined> {
    const rows = await this.#reader()
      .selectFrom('account_identities')
      .select(['identity', 'account', 'merged_at'])
      .where((eb) =>
        eb(
          'account',
          '=',
          eb.fn.coalesce(
            eb
              .selectFrom('account_identities as merged')
              .select('merged.account')
              .where('merged.identity', '=', identity),
            eb.val(identity),
          ),
        ),
      )
      .orderBy('merged_at')
      .orderBy('identity')
      .execute();
    const [first] = rows;
    return (
      first &&
      Account.fromSnapshot({
        identity: first.account,
        merged: rows.map((row) => ({ identity: row.identity, mergedAt: row.merged_at })),
      })
    );
  }

  async delete(identity: string): Promise<void> {
    const account = await this.findByIdentity(identity);
    if (account) {
      await this.#reader()
        .deleteFrom('account_identities')
        .where('account', '=', account.identity)
        .execute();
    }
  }

  /** The transaction of the command, if any: a job has a single connection, which it holds. */
  #reader(): Kysely<IdentityTables> {
    return currentTransaction<IdentityTables>() ?? this.#db;
  }
}
