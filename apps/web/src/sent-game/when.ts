import type { TFunction } from 'i18next';

/** How far a moment is from today, which decides how it is said. */
export type WhenKind = 'today' | 'tomorrow' | 'weekday' | 'date';

/** A moment as a sent game says it: when it closes, when its result is deleted. */
export interface WhenParts {
  readonly kind: WhenKind;
  /** The hour, as the language writes it: «16:00», «4:00 PM». */
  readonly time: string;
  /** The day of the week, as the language writes it: «viernes». */
  readonly weekday: string;
  /** The day of the month, for a moment more than six days away. */
  readonly day: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The calendar days from the day of `now` to the day of `at`, on the clock of the device. */
function daysBetween(now: Date, at: Date): number {
  const dayOf = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((dayOf(at) - dayOf(now)) / MS_PER_DAY);
}

/**
 * The parts to say a moment with, from `now`: today, tomorrow, a day of this week, or a date. The
 * screen corrects `now` with the clock of the server, as the room does.
 */
export function whenPartsOf(at: Date, now: Date, language: string): WhenParts {
  const days = daysBetween(now, at);
  return {
    kind: days <= 0 ? 'today' : days === 1 ? 'tomorrow' : days <= 6 ? 'weekday' : 'date',
    time: new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' }).format(at),
    weekday: new Intl.DateTimeFormat(language, { weekday: 'long' }).format(at),
    day: new Intl.DateTimeFormat(language, { day: 'numeric' }).format(at),
  };
}

/** A moment, said on its own: «mañana a las 16:00», «el viernes a las 16:00», «el miércoles 9 a las 16:00». */
export function whenOf(at: Date, now: Date, t: TFunction, language: string): string {
  const parts = whenPartsOf(at, now, language);
  return t(`sentGame.when.${parts.kind}`, { ...parts });
}

/** The clock of the server, from the time it said when it answered: the device may be wrong. */
export function serverClock(serverTime: string, receivedAt = Date.now()): () => Date {
  const skew = Date.parse(serverTime) - receivedAt;
  return () => new Date(Date.now() + skew);
}
