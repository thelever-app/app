import type { ConsentCount, ConsentCounters } from '@thelever-app/consent';
import { instruments } from '../telemetry/instruments.ts';

/** The consent counters are a metric of the room server: a count, with nothing of who answered. */
export class MeteredConsentCounters implements ConsentCounters {
  async count(counts: readonly ConsentCount[]): Promise<void> {
    for (const { consent, outcome, moment, language } of counts) {
      instruments().datasetConsents.add(1, { consent, outcome, moment, language });
    }
  }
}
