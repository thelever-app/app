import type {
  DailyRequestKind,
  DailyRequests,
} from '../../application/ports/daily-requests.port.ts';

export class InMemoryDailyRequests implements DailyRequests {
  /** By day, then by identity and kind. */
  readonly #counts = new Map<string, Map<string, number>>();

  async take(
    identity: string,
    kind: DailyRequestKind,
    day: string,
    limit: number,
  ): Promise<boolean> {
    const counts = this.#counts.get(day) ?? new Map<string, number>();
    this.#counts.set(day, counts);
    const key = JSON.stringify([identity, kind]);
    const taken = counts.get(key) ?? 0;
    if (taken >= limit) return false;
    counts.set(key, taken + 1);
    return true;
  }

  async forgetBefore(day: string): Promise<number> {
    let forgotten = 0;
    for (const [counted, counts] of this.#counts) {
      if (counted >= day) continue;
      forgotten += counts.size;
      this.#counts.delete(counted);
    }
    return forgotten;
  }

  async forgetOf(identity: string): Promise<void> {
    for (const counts of this.#counts.values()) {
      for (const key of counts.keys()) {
        if ((JSON.parse(key) as [string, string])[0] === identity) counts.delete(key);
      }
    }
  }
}
