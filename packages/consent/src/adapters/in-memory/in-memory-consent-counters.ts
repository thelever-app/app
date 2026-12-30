import type {
  ConsentCount,
  ConsentCounters,
} from '../../application/ports/consent-counters.port.ts';

/** Keeps every answer counted, in the order they came. */
export class InMemoryConsentCounters implements ConsentCounters {
  readonly counted: ConsentCount[] = [];

  async count(counts: readonly ConsentCount[]): Promise<void> {
    this.counted.push(...counts);
  }
}
