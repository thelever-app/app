import type { AnalyticsEvents } from '../ports/analytics-events.port.ts';
import type { AnalyticsObjectionRepository } from '../ports/analytics-objection-repository.port.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: the account objects to product analytics if either objected,
 * since the first time, and what the other recorded before is deleted, as objecting deletes it.
 * What each accepted stays with its own identity, which the account keeps as its own.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #objections: AnalyticsObjectionRepository;
  readonly #events: AnalyticsEvents;

  constructor(objections: AnalyticsObjectionRepository, events: AnalyticsEvents) {
    this.#objections = objections;
    this.#events = events;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    const fromObjectedAt = await this.#objections.objectedAt(from);
    const intoObjectedAt = await this.#objections.objectedAt(into);
    if (!fromObjectedAt && !intoObjectedAt) return;
    if (fromObjectedAt) {
      await this.#objections.object(into, fromObjectedAt);
      await this.#objections.lift(from);
    }
    if (!fromObjectedAt) await this.#events.erase(from);
    if (!intoObjectedAt) await this.#events.erase(into);
  }
}
