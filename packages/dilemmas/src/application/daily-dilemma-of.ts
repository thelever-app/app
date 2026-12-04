import type { Dilemma } from '../domain/entities/dilemma.ts';
import type { DailyAmbience } from '../domain/services/daily-dilemma.ts';
import type { Clock } from './ports/clock.port.ts';
import type { DailySchedule } from './ports/daily-schedule.port.ts';
import type { DilemmaRepository } from './ports/dilemma-repository.port.ts';
import { NotTodayError } from './errors/not-today.error.ts';
import { isTodaySomewhere } from './daily-day.ts';

/** The day, once checked it is today somewhere: NotTodayError otherwise. */
export function today(day: string, clock: Clock): string {
  if (!isTodaySomewhere(day, clock.now())) throw new NotTodayError(day);
  return day;
}

/** The original scheduled for that day and ambience, at its current version, if there is one. */
export async function scheduledOriginal(
  dilemmaRepository: DilemmaRepository,
  schedule: DailySchedule,
  day: string,
  ambience: DailyAmbience,
): Promise<Dilemma | undefined> {
  const dilemmaId = await schedule.find(day, ambience);
  return dilemmaId === undefined ? undefined : dilemmaRepository.findById(dilemmaId);
}

/** The original as read in that language: its translation, or the original if it has none. */
export async function inLanguage(
  dilemmaRepository: DilemmaRepository,
  original: Dilemma,
  language: string,
): Promise<Dilemma> {
  if (original.language === language) return original;
  const translation = await dilemmaRepository.findTranslation(
    { dilemmaId: original.id, version: original.version },
    language,
  );
  return translation ?? original;
}
