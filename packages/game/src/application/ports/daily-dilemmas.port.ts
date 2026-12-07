import type { LeagueAmbience } from '../../domain/entities/league.ts';
import type { LeagueDayDilemma } from '../../domain/entities/league-day.ts';

/**
 * The daily dilemmas and the votes of the day, which Dilemas keeps: a league plays the daily
 * dilemmas it chose with the votes its members give, alone or in any league, once.
 */
/** A daily dilemma as a member reads it in a league, in their language. */
export interface DailyDilemmaReading {
  readonly name?: string;
  readonly category: string;
  readonly language: string;
  readonly text: string;
  /** In the language read, each with the id of the option of the original the league plays. */
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
}

export interface DailyDilemmas {
  /** The original scheduled that day for that ambience, with the ids of its options; null if none. */
  dilemmaOf(day: string, ambience: LeagueAmbience): Promise<LeagueDayDilemma | null>;
  /** The option of the original that identity voted in that daily dilemma, if it did and it is kept. */
  voteOf(identity: string, dilemma: LeagueDayDilemma): Promise<string | null>;
  /** How a member reads the daily dilemma in their language. */
  read(dilemma: LeagueDayDilemma, language: string): Promise<DailyDilemmaReading>;
  /** Casts the vote of the day of that identity, in a league: an option of the original. */
  cast(vote: {
    readonly identity: string;
    readonly day: string;
    readonly ambience: LeagueAmbience;
    readonly dilemma: LeagueDayDilemma;
    readonly optionId: string;
    readonly underEighteen: boolean;
  }): Promise<void>;
}
