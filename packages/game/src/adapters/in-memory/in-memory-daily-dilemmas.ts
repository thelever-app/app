import type {
  DailyDilemmaReading,
  DailyDilemmas,
} from '../../application/ports/daily-dilemmas.port.ts';
import type { LeagueAmbience } from '../../domain/entities/league.ts';
import type { LeagueDayDilemma } from '../../domain/entities/league-day.ts';

/**
 * The daily dilemmas as the tests schedule them, and the votes of the day given through them: the
 * one place a vote to each daily dilemma lives, as in Dilemas.
 */
export class InMemoryDailyDilemmas implements DailyDilemmas {
  readonly #scheduled = new Map<string, LeagueDayDilemma>();
  readonly #votes = new Map<string, string>();

  /** Schedules the daily dilemma of that day and ambience. */
  schedule(day: string, ambience: LeagueAmbience, dilemma: LeagueDayDilemma): void {
    this.#scheduled.set(JSON.stringify([day, ambience]), dilemma);
  }

  /** Records a vote given alone. */
  voteAlone(identity: string, dilemma: LeagueDayDilemma, optionId: string): void {
    this.#votes.set(voteKey(identity, dilemma), optionId);
  }

  async dilemmaOf(day: string, ambience: LeagueAmbience): Promise<LeagueDayDilemma | null> {
    return this.#scheduled.get(JSON.stringify([day, ambience])) ?? null;
  }

  async voteOf(identity: string, dilemma: LeagueDayDilemma): Promise<string | null> {
    return this.#votes.get(voteKey(identity, dilemma)) ?? null;
  }

  async read(dilemma: LeagueDayDilemma, language: string): Promise<DailyDilemmaReading> {
    return {
      category: 'honesty',
      language,
      text: `${language}:${dilemma.dilemmaId}`,
      options: dilemma.optionIds.map((optionId) => ({ optionId, text: `${language}:${optionId}` })),
      world: { shown: false, answers: 0, needed: 20 },
    };
  }

  async cast({ identity, dilemma, optionId }: Parameters<DailyDilemmas['cast']>[0]): Promise<void> {
    const key = voteKey(identity, dilemma);
    if (this.#votes.has(key)) throw new Error(`${identity} already voted ${dilemma.dilemmaId}`);
    this.#votes.set(key, optionId);
  }
}

function voteKey(identity: string, { dilemmaId, version }: LeagueDayDilemma): string {
  return JSON.stringify([identity, dilemmaId, version]);
}
