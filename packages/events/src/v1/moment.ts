import type { PartOfDay } from './research-event.ts';

/** The day and the part of the day of a moment, both in UTC: all an event tells of when it was. */
export function dayAndPartOf(at: Date): { readonly date: string; readonly partOfDay: PartOfDay } {
  return { date: at.toISOString().slice(0, 10), partOfDay: partOfDayAt(at.getUTCHours()) };
}

function partOfDayAt(hour: number): PartOfDay {
  if (hour < 6) return 'night';
  if (hour < 12) return 'morning';
  return hour < 18 ? 'afternoon' : 'evening';
}
