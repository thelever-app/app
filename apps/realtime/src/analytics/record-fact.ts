import type {
  RecordAnalyticsEvent,
  RecordAnalyticsEventInput,
} from '@thelever-app/analytics/published';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * Records what a player has just done for the product analytics, as a command of its own: when it
 * fails, the analytics lose the fact, and what the player did stays done.
 */
export async function recordFact(
  recordAnalyticsEvent: RecordAnalyticsEvent,
  runCommand: RunCommand,
  event: RecordAnalyticsEventInput,
): Promise<void> {
  try {
    await runCommand(() => recordAnalyticsEvent.execute(event));
  } catch {
    // The analytics lose this fact.
  }
}
