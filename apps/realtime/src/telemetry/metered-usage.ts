import type { Attributes } from '@opentelemetry/api';
import type { Usage, UsageFact } from '@thelever-app/game';
import { instruments } from './instruments.ts';

/**
 * The facts of use go on to the analytics, and those of the sent games and of the leagues are also
 * counted in a metric, never with an id nor an identity, for the dashboards: the rooms already have
 * the metrics of their messages.
 */
export class MeteredUsage implements Usage {
  readonly #usage: Usage;

  constructor(usage: Usage) {
    this.#usage = usage;
  }

  async record(fact: UsageFact): Promise<void> {
    const sentGame = sentGameAttributesOf(fact);
    if (sentGame) instruments().sentGames.add(1, sentGame);
    const league = leagueAttributesOf(fact);
    if (league) instruments().leagues.add(1, league);
    await this.#usage.record(fact);
  }
}

/** What the metric of the sent games tells of the fact; none for a fact of anything else. */
function sentGameAttributesOf(fact: UsageFact): Attributes | undefined {
  switch (fact.kind) {
    case 'sent-game-sent':
      return {
        fact: 'sent',
        'deadline.hours': String(fact.deadlineHours),
        'sent.from': fact.fromRoom ? 'room' : fact.fromDilemma ? 'dilemma' : 'other',
      };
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

/** What the metric of the leagues tells of the fact; none for a fact of anything else. */
function leagueAttributesOf(fact: UsageFact): Attributes | undefined {
  switch (fact.kind) {
    case 'league-founded':
      return { fact: 'founded', 'daily.dilemmas': fact.dailyDilemmas.join('+') };
    case 'league-joined':
      return { fact: 'joined' };
    case 'league-left':
      return { fact: 'left', 'left.by': fact.by };
    case 'league-answered':
      return { fact: 'answered' };
    case 'league-reminded':
      return { fact: 'reminded' };
    default:
      return undefined;
  }
}
