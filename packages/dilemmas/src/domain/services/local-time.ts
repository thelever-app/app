/**
 * The time on the clock of a device, in its time zone as IANA names it, such as `Europe/Madrid`.
 * A day is written `YYYY-MM-DD`.
 */
const FORMATS = new Map<string, Intl.DateTimeFormat>();

/** Whether IANA knows that time zone. */
export function isTimeZone(timeZone: string): boolean {
  try {
    formatIn(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The day and the hour, from 0 to 23, on the clock of that time zone at that instant. */
export function localTimeOf(
  at: Date,
  timeZone: string,
): { readonly day: string; readonly hour: number } {
  const parts = Object.fromEntries(
    formatIn(timeZone)
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  ) as Record<'year' | 'month' | 'day' | 'hour', string>;
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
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
      hourCycle: 'h23',
    });
    FORMATS.set(timeZone, format);
  }
  return format;
}
