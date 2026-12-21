import type { DailyClassicDilemmaOutput } from '@thelever-app/dilemmas';
import type { BuiltSite, SiteFile } from './build-site.ts';

/** The classic daily dilemma of a day in a language; null on a day without one. */
export interface DailyClassic {
  readonly day: string;
  readonly language: string;
  readonly dilemma: DailyClassicDilemmaOutput | null;
}

/** How the job reads the classic daily dilemma of a day in a language. */
export type ReadDailyClassic = (query: {
  readonly day: string;
  readonly language: string;
}) => Promise<DailyClassicDilemmaOutput | null>;

export const JSON_TYPE = 'application/json; charset=utf-8';
const DAY_MS = 24 * 60 * 60 * 1000;
const ADDRESS = /^\/_site\/daily\/classic\/(\d{4}-\d{2}-\d{2})\/([a-z]{2})\.json$/;

/**
 * The days the job publishes when it runs: yesterday, today, tomorrow and the day after in UTC.
 * A device is between 12 hours behind and 14 ahead of UTC, so its day is among them until the next
 * run, a day later, and still the one after if that run fails.
 */
export function daysToPublishAt(now: Date): readonly string[] {
  return [-1, 0, 1, 2].map((offset) =>
    new Date(now.getTime() + offset * DAY_MS).toISOString().slice(0, 10),
  );
}

/** The classic daily dilemma of each of those days in each of those languages. */
export async function dailyClassicsOf(
  read: ReadDailyClassic,
  days: readonly string[],
  languages: readonly string[],
): Promise<readonly DailyClassic[]> {
  return Promise.all(
    days.flatMap((day) =>
      languages.map(async (language) => ({
        day,
        language,
        dilemma: await read({ day, language }),
      })),
    ),
  );
}

/** The file of the classic daily dilemma of a day in a language. */
export function dailyClassicFileOf(day: string, language: string): string {
  return `daily/classic/${day}/${language}.json`;
}

/**
 * The file the address of a classic daily dilemma names, `/_site/daily/classic/{day}/{language}.json`,
 * if it is one of a language of the web; undefined for any other address.
 */
export function dailyClassicFileAt(path: string, languages: readonly string[]): string | undefined {
  const [, day, language] = ADDRESS.exec(path) ?? [];
  if (day === undefined || language === undefined || !languages.includes(language)) {
    return undefined;
  }
  return dailyClassicFileOf(day, language);
}

/**
 * The site with a file for the classic daily dilemma of each day and language, which the widget
 * other websites embed reads: a `DailyClassicDilemmaResponseDto` of `@thelever-app/protocol`.
 */
export function withDailyClassics(site: BuiltSite, classics: readonly DailyClassic[]): BuiltSite {
  const files = new Map<string, SiteFile>(site.files);
  for (const { day, language, dilemma } of classics) {
    files.set(dailyClassicFileOf(day, language), {
      body: JSON.stringify({ dilemma }),
      contentType: JSON_TYPE,
    });
  }
  return { ...site, files };
}
