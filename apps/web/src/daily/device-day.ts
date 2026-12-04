/** The time zone of the device, as IANA names it, which says when its day changes. */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';
}

/** The day (`YYYY-MM-DD`) it is at that instant in that time zone. */
export function dayIn(at: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The day it is now on the device. */
export function today(): string {
  return dayIn(new Date(), deviceTimeZone());
}
