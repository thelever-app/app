const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * The week of the world ranking a day (`YYYY-MM-DD`) counts in, by the Monday it starts on: the
 * weeks go from Monday to Sunday by the date of the daily dilemma, the same everywhere.
 */
export function weekOf(day: string): string {
  const date = dateOf(day);
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  return dayOf(date.getTime() - sinceMonday * MS_PER_DAY);
}

/** The Sunday of the week that starts on that Monday. */
export function lastDayOf(week: string): string {
  return dayOf(dateOf(week).getTime() + 6 * MS_PER_DAY);
}

/** The week before the one that starts on that Monday. */
export function previousWeekOf(week: string): string {
  return dayOf(dateOf(week).getTime() - 7 * MS_PER_DAY);
}

function dateOf(day: string): Date {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, date));
}

function dayOf(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}
