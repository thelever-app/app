import { dayAndPartOf } from '@thelever-app/events';
import type { Contributor } from '../../domain/contributor.ts';
import type { GroupGame } from '../../domain/group-game.ts';
import { passThroughTheGate } from '../../domain/services/consent-gate.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { Contributors } from '../ports/contributors.port.ts';
import type { GateLog } from '../ports/gate-log.port.ts';
import type { References } from '../ports/references.port.ts';
import type { ResearchRecords } from '../ports/research-records.port.ts';

/** Takes to the dataset what the consent gate lets in of some games, just before they are deleted. */
export interface ContributeGames {
  /** The games of one room in the order they were played, or a single game that stands alone. */
  execute(input: {
    readonly games: readonly GroupGame[];
    readonly sameRoom: boolean;
  }): Promise<void>;
}

/**
 * The consent that counts is the one that stands now, not the one when playing: who gave it after
 * the game contributes it, and who withdrew it does not. It runs in the command that deletes the
 * games, so each one enters once, or stays whole for the next try.
 */
export class ContributeGamesUseCase implements ContributeGames {
  readonly #contributors: Contributors;
  readonly #records: ResearchRecords;
  readonly #gateLog: GateLog;
  readonly #references: References;
  readonly #clock: Clock;

  constructor(
    contributors: Contributors,
    records: ResearchRecords,
    gateLog: GateLog,
    references: References,
    clock: Clock,
  ) {
    this.#contributors = contributors;
    this.#records = records;
    this.#gateLog = gateLog;
    this.#references = references;
    this.#clock = clock;
  }

  async execute({
    games,
    sameRoom,
  }: {
    readonly games: readonly GroupGame[];
    readonly sameRoom: boolean;
  }): Promise<void> {
    const { date: today } = dayAndPartOf(this.#clock.now());
    const session = sameRoom ? this.#references.next() : null;
    for (const [index, game] of games.entries()) {
      const { events, decisions } = passThroughTheGate(game, await this.#contributorsOf(game), {
        game: this.#references.next(),
        session,
        orderInSession: index + 1,
      });
      await this.#records.add(events.map((event) => ({ event, enteredOn: today })));
      await this.#gateLog.record(
        decisions.map((decision) => ({ ...decision, on: today, from: game.playedIn })),
      );
    }
  }

  async #contributorsOf({ players, playedOn }: GroupGame): Promise<Map<string, Contributor>> {
    const found = new Map<string, Contributor>();
    for (const { identity } of players) {
      if (identity === null || found.has(identity)) continue;
      found.set(identity, await this.#contributors.find(identity, playedOn.date));
    }
    return found;
  }
}
