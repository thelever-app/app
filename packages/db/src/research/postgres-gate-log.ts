import type { GateLog, LoggedDecision } from '@thelever-app/research';
import type { Kysely } from 'kysely';
import type { ResearchTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/** The log of the consent gate, one row per decision, which nothing changes afterwards. */
export class PostgresGateLog implements GateLog {
  readonly #db: Kysely<ResearchTables>;

  constructor(db: Kysely<ResearchTables>) {
    this.#db = db;
  }

  async record(decisions: readonly LoggedDecision[]): Promise<void> {
    if (decisions.length === 0) return;
    await (currentTransaction<ResearchTables>() ?? this.#db)
      .insertInto('research.gate_decisions')
      .values(
        decisions.map((decision) => ({
          decided_on: decision.on,
          played_in: decision.from,
          outcome: decision.outcome,
          consent_version: decision.outcome === 'entered' ? decision.consentVersion : null,
          reason: decision.outcome === 'left-out' ? decision.reason : null,
          events: decision.events,
        })),
      )
      .execute();
  }
}
