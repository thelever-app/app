import { dayAndPartOf, type DilemmaVotedAlone, SCHEMA_VERSION } from '@thelever-app/events';
import type { Clock } from '../ports/clock.port.ts';
import type { Contributors } from '../ports/contributors.port.ts';
import type { GateLog } from '../ports/gate-log.port.ts';
import type { ResearchRecords } from '../ports/research-records.port.ts';

export type VoteAlone = { readonly identity: string } & Pick<
  DilemmaVotedAlone,
  'dilemma' | 'option' | 'language' | 'votedFrom' | 'worldPrediction'
>;

/** Takes to the dataset the vote someone has just given alone, if the consent gate lets it in. */
export interface ContributeVoteAlone {
  execute(vote: VoteAlone): Promise<void>;
}

/**
 * Nothing keeps what was voted alone with who voted it, so the gate decides as it is cast: it
 * enters only with the research consent given before, and of an adult.
 */
export class ContributeVoteAloneUseCase implements ContributeVoteAlone {
  readonly #contributors: Contributors;
  readonly #records: ResearchRecords;
  readonly #gateLog: GateLog;
  readonly #clock: Clock;

  constructor(
    contributors: Contributors,
    records: ResearchRecords,
    gateLog: GateLog,
    clock: Clock,
  ) {
    this.#contributors = contributors;
    this.#records = records;
    this.#gateLog = gateLog;
    this.#clock = clock;
  }

  async execute({ identity, ...vote }: VoteAlone): Promise<void> {
    const now = dayAndPartOf(this.#clock.now());
    const { researchConsent, adultWhenPlaying } = await this.#contributors.find(identity, now.date);
    const from = { on: now.date, from: 'alone', events: 1 } as const;
    if (!adultWhenPlaying || !researchConsent) {
      const reason = adultWhenPlaying ? 'no-consent' : 'under-eighteen';
      await this.#gateLog.record([{ ...from, outcome: 'left-out', reason }]);
      return;
    }
    const { researchId, version } = researchConsent;
    await this.#records.add([
      {
        enteredOn: now.date,
        event: {
          kind: 'dilemma-voted-alone',
          schemaVersion: SCHEMA_VERSION,
          ...now,
          researchId,
          consent: { whenPlaying: version, onEntering: version },
          ...vote,
        },
      },
    ]);
    await this.#gateLog.record([{ ...from, outcome: 'entered', consentVersion: version }]);
  }
}
