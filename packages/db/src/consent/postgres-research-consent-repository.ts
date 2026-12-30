import {
  type ConsentGrant,
  ResearchConsent,
  type ResearchConsentRepository,
  type ResearchConsentSnapshot,
} from '@thelever-app/consent';
import { type Kysely, sql, type Transaction } from 'kysely';
import type { ConsentTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/**
 * What each identity answered to the research question, one row each, and its research ids in
 * their own table: the one in use and the retired ones.
 */
export class PostgresResearchConsentRepository implements ResearchConsentRepository {
  readonly #db: Kysely<ConsentTables>;

  constructor(db: Kysely<ConsentTables>) {
    this.#db = db;
  }

  /**
   * Inside a command, whoever reads it to change it, or to let research records in by it, waits for
   * the others: the reminder kept at once with an answer would undo it, and a consent could be
   * withdrawn while records enter with it. Also when there is no row yet to lock.
   */
  async findByIdentity(identity: string): Promise<ResearchConsent> {
    const transaction = currentTransaction<ConsentTables>();
    const db = transaction ?? this.#db;
    if (transaction) {
      await sql`
        select pg_advisory_xact_lock(hashtextextended('research-consent:' || ${identity}, 0))
      `.execute(transaction);
    }
    const row = await db
      .selectFrom('research_consents')
      .selectAll()
      .where('identity', '=', identity)
      .executeTakeFirst();
    if (!row) return ResearchConsent.unanswered(identity);
    const ids = await db
      .selectFrom('research_ids')
      .select(['research_id', 'retired_at'])
      .where('identity', '=', identity)
      .orderBy('retired_at')
      .execute();
    return ResearchConsent.fromSnapshot({
      identity,
      research: grantOf(row.research_version, row.research_given_at, row.research_withdrawn_at),
      commercialLicence: grantOf(
        row.commercial_licence_version,
        row.commercial_licence_given_at,
        row.commercial_licence_withdrawn_at,
      ),
      researchId: ids.find(({ retired_at }) => retired_at === null)?.research_id ?? null,
      retiredResearchIds: ids.flatMap(({ research_id, retired_at }) =>
        retired_at ? [{ researchId: research_id, retiredAt: retired_at }] : [],
      ),
      answeredAt: row.answered_at,
      remindedAt: row.reminded_at,
    });
  }

  async findIdentitiesWithRetiredResearchIds(): Promise<readonly string[]> {
    const rows = await (currentTransaction<ConsentTables>() ?? this.#db)
      .selectFrom('research_ids')
      .select('identity')
      .distinct()
      .where('retired_at', 'is not', null)
      .orderBy('identity')
      .execute();
    return rows.map(({ identity }) => identity);
  }

  /** The row and its research ids change together, in the transaction of the command if any. */
  async save(consent: ResearchConsent): Promise<void> {
    const snapshot = consent.toSnapshot();
    const transaction = currentTransaction<ConsentTables>();
    if (transaction) return save(transaction, snapshot);
    await this.#db.transaction().execute((own) => save(own, snapshot));
  }
}

function grantOf(
  version: number | null,
  givenAt: Date | null,
  withdrawnAt: Date | null,
): ConsentGrant | null {
  return version !== null && givenAt ? { version, givenAt, withdrawnAt } : null;
}

async function save(
  db: Transaction<ConsentTables>,
  snapshot: ResearchConsentSnapshot,
): Promise<void> {
  const { identity, research, commercialLicence, researchId, retiredResearchIds } = snapshot;
  const values = {
    research_version: research?.version ?? null,
    research_given_at: research?.givenAt ?? null,
    research_withdrawn_at: research?.withdrawnAt ?? null,
    commercial_licence_version: commercialLicence?.version ?? null,
    commercial_licence_given_at: commercialLicence?.givenAt ?? null,
    commercial_licence_withdrawn_at: commercialLicence?.withdrawnAt ?? null,
    answered_at: snapshot.answeredAt,
    reminded_at: snapshot.remindedAt,
  };
  await db
    .insertInto('research_consents')
    .values({ identity, ...values })
    .onConflict((conflict) => conflict.column('identity').doUpdateSet(values))
    .execute();

  // The retired ones first, so the one in use never meets another one in use of the same identity.
  const ids = [
    ...retiredResearchIds.map(({ researchId: id, retiredAt }) => ({ id, retiredAt })),
    ...(researchId ? [{ id: researchId, retiredAt: null }] : []),
  ];
  const kept = ids.map(({ id }) => id);
  let forgotten = db.deleteFrom('research_ids').where('identity', '=', identity);
  if (kept.length > 0) forgotten = forgotten.where('research_id', 'not in', kept);
  await forgotten.execute();
  for (const { id, retiredAt } of ids) {
    await db
      .insertInto('research_ids')
      .values({ research_id: id, identity, retired_at: retiredAt })
      .onConflict((conflict) =>
        // Also the identity: an account takes over the research ids of a device that signs in.
        conflict.column('research_id').doUpdateSet({ identity, retired_at: retiredAt }),
      )
      .execute();
  }
}
