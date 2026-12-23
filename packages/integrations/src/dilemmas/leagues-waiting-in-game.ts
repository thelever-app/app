import type { LeaguesWaiting } from '@thelever-app/dilemmas';
import type { ListYourLeagues } from '@thelever-app/game/published';

/**
 * The leagues of Game that wait for a player: those with a daily dilemma on their day now the
 * player has not answered, but those where they rest, the one the player last answered in first.
 */
export class LeaguesWaitingInGame implements LeaguesWaiting {
  readonly #listYourLeagues: ListYourLeagues;

  constructor(listYourLeagues: ListYourLeagues) {
    this.#listYourLeagues = listYourLeagues;
  }

  async waitingFor(identity: string): Promise<string | undefined> {
    const waiting = (await this.#listYourLeagues.execute({ identity }))
      .filter(({ resting, today }) => !resting && today.some(({ answered }) => !answered))
      .sort((a, b) => (b.lastAnsweredOn ?? '').localeCompare(a.lastAnsweredOn ?? ''));
    return waiting[0]?.name;
  }
}
