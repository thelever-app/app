const MS_PER_HOUR = 60 * 60 * 1000;

/** The furthest behind UTC any place is, and the furthest ahead. */
const WESTERNMOST_OFFSET_HOURS = -12;
const EASTERNMOST_OFFSET_HOURS = 14;

/** How long a vote to a daily dilemma is kept after its day ends everywhere. */
const KEPT_AFTER_THE_DAY_MS = 24 * MS_PER_HOUR;

/** Whether the day (`YYYY-MM-DD`) is today somewhere on the planet at that instant. */
export function isTodaySomewhere(day: string, now: Date): boolean {
  return (
    day >= dayAtOffset(now, WESTERNMOST_OFFSET_HOURS) &&
    day <= dayAtOffset(now, EASTERNMOST_OFFSET_HOURS)
  );
}

/** When the day ends in the last place where it ends. */
export function endsEverywhereOf(day: string): Date {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, date + 1) - WESTERNMOST_OFFSET_HOURS * MS_PER_HOUR);
}

/** A day after the day ends in the last place where it ends. */
export function keptUntilOf(day: string): Date {
  return new Date(endsEverywhereOf(day).getTime() + KEPT_AFTER_THE_DAY_MS);
}

function dayAtOffset(now: Date, offsetHours: number): string {
  return new Date(now.getTime() + offsetHours * MS_PER_HOUR).toISOString().slice(0, 10);
}
