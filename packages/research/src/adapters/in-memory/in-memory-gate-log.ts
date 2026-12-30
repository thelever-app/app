import type { GateLog, LoggedDecision } from '../../application/ports/gate-log.port.ts';

export class InMemoryGateLog implements GateLog {
  readonly #decisions: LoggedDecision[] = [];

  get all(): readonly LoggedDecision[] {
    return [...this.#decisions];
  }

  async record(decisions: readonly LoggedDecision[]): Promise<void> {
    this.#decisions.push(...decisions);
  }
}
