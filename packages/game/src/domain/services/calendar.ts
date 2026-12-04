/**
 * The days of the leagues and of the daily dilemma, in a time zone: one changes into the next at
 * midnight there, whatever the changes of the clock. A day is written `YYYY-MM-DD`, and a time zone
 * as IANA names it, such as `Europe/Madrid`.
 */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const FORMATS = new Map<string, Intl.DateTimeFormat>();

/** The days from Monday to Sunday of a week. */
export interface Week {
  readonly monday: string;
  readonly sunday: string;
}

/** Whether IANA knows that time zone. */
export function isTimeZone(timeZone: string): boolean {
  try {
    formatIn(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The day it is in that time zone at that instant. */
export function dayOf(at: Date, timeZone: string): string {
  const { year, month, day } = partsIn(at, timeZone);
  return `${year}-${month}-${day}`;
}

/** The step the clock may jump by: some time zones change by half or three quarters of an hour. */
const QUARTER_OF_AN_HOUR_MS = 15 * 60 * 1000;

/** The instant the day starts in that time zone: its midnight. */
export function startOfDay(day: string, timeZone: string): Date {
  const asUtc = utcMidnightOf(day);
  // Two passes settle the days the clock changes: the offset of the instant first found may be
  // the one of the other side of the change.
  let start = asUtc - offsetAt(new Date(asUtc), timeZone);
  start = asUtc - offsetAt(new Date(start), timeZone);
  // Where the clock jumps at midnight, the day has no 0:00: it starts at the jump, which falls on
  // a quarter of an hour.
  while (dayOf(new Date(start), timeZone) < day) start += QUARTER_OF_AN_HOUR_MS;
  return new Date(start);
}

/** The day so many days after (or before, if negative). */
export function addDays(day: string, days: number): string {
  return new Date(utcMidnightOf(day) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** The week of the day, from Monday to Sunday. */
export function weekOf(day: string): Week {
  const sinceMonday = (new Date(utcMidnightOf(day)).getUTCDay() + 6) % 7;
  const monday = addDays(day, -sinceMonday);
  return { monday, sunday: addDays(monday, 6) };
}

function utcMidnightOf(day: string): number {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, date);
}

/** How far ahead of UTC the time zone is at that instant. */
function offsetAt(at: Date, timeZone: string): number {
  const { year, month, day, hour, minute, second } = partsIn(at, timeZone);
  const wall = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  );
  return wall - Math.floor(at.getTime() / 1000) * 1000;
}

function formatIn(timeZone: string): Intl.DateTimeFormat {
  let format = FORMATS.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    FORMATS.set(timeZone, format);
  }
  return format;
}

function partsIn(
  at: Date,
  timeZone: string,
): Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', string> {
  const parts = Object.fromEntries(
    formatIn(timeZone)
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  ) as Record<string, string>;
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
    second: parts.second!,
  };
}
