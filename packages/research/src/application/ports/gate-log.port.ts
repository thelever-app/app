import type { GateDecision } from '../../domain/services/consent-gate.ts';
import type { ResearchEvent } from '@thelever-app/events';

/** A decision of the consent gate, with what it was about; never who, nor what they did. */
export type LoggedDecision = GateDecision & {
  readonly on: string;
  readonly from: Extract<ResearchEvent, { kind: 'game-played' }>['playedIn'] | 'alone';
};

/** Where what the consent gate let in and left out is kept, to prove how it decides. */
export interface GateLog {
  record(decisions: readonly LoggedDecision[]): Promise<void>;
}
