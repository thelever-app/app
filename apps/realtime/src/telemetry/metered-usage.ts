import type { Attributes } from '@opentelemetry/api';
import type { Usage, UsageFact } from '@thelever-app/game';
import { instruments } from './instruments.ts';

/**
 * The facts of use go on to the analytics, and those of the sent games are also counted in a
 * metric, never with an id nor an identity, for the dashboards: the rooms already have the metrics
 * of their messages.
 */
export class MeteredUsage implements Usage {
  readonly #usage: Usage;

  constructor(usage: Usage) {
    this.#usage = usage;
  }

  async record(fact: UsageFact): Promise<void> {
    const attributes = sentGameAttributesOf(fact);
    if (attributes) instruments().sentGames.add(1, attributes);
    await this.#usage.record(fact);
  }
}

/** What the metric of the sent games tells of the fact; none for a fact of a room. */
function sentGameAttributesOf(fact: UsageFact): Attributes | undefined {
  switch (fact.kind) {
    case 'sent-game-sent':
      return { fact: 'sent', 'deadline.hours': String(fact.deadlineHours) };
    case 'sent-game-claimed':
      return { fact: 'claimed' };
    case 'sent-game-finished':
      return { fact: 'finished' };
    case 'sent-game-closed':
      return { fact: 'closed', 'closed.by': fact.by };
    case 'sent-game-shared':
      return { fact: 'shared', what: fact.what };
    default:
      return undefined;
  }
}
