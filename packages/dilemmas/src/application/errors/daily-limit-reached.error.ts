import type { DailyRequestKind } from '../ports/daily-requests.port.ts';

/**
 * The player reached the daily limit of previews or of saves of dilemmas: the filter is not asked,
 * and they can go on the next day (UTC).
 */
export class DailyLimitReachedError extends Error {
  readonly kind: DailyRequestKind;

  constructor(kind: DailyRequestKind) {
    super(`the daily limit of ${kind} requests was reached`);
    this.name = 'DailyLimitReachedError';
    this.kind = kind;
  }
}
