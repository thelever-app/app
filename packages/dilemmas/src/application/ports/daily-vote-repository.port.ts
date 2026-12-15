import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';

/**
 * The vote of a player to a daily dilemma (glossary, «Voto del día»): one for each daily
 * dilemma, given alone or in a league, which counts once in the world result.
 */
export interface DailyVote {
  readonly identity: string;
  readonly day: string;
  readonly ambience: DailyAmbience;
  /** The original and its version, which every translation shares. */
  readonly dilemmaId: string;
  readonly version: number;
  /** The position of the option voted, the same in every translation. */
  readonly position: number;
  /**
   * The share of the world the player predicted for each option, by its position; null for a vote
   * given in a league.
   */
  readonly worldPrediction: readonly number[] | null;
  /**
   * Whether the player was shown how the world voted it: from then on, a vote given in a league
   * can no longer get a prediction of the world.
   */
  readonly worldSeen: boolean;
  /** Until when it is kept: a day after that day ends everywhere; then only the count stays. */
  readonly keptUntil: Date;
}

export interface DailyVoteRepository {
  /**
   * Saving again the vote of the same day never takes away its prediction of the world nor the mark
   * that the world result was seen: a copy read before either was given cannot undo it.
   */
  save(vote: DailyVote): Promise<void>;
  /** The vote of that identity to that version of a daily dilemma, if it gave one and it is kept. */
  find(identity: string, dilemmaId: string, version: number): Promise<DailyVote | undefined>;
  /** Every vote of that identity it keeps, by day. */
  findOf(identity: string): Promise<DailyVote[]>;
  /** Every vote it keeps of that day and ambience, of every identity. */
  findOfDay(day: string, ambience: DailyAmbience): Promise<DailyVote[]>;
  /** Forgets the votes kept until before that instant; their counts stay in the world result. */
  forgetKeptUntilBefore(at: Date): Promise<number>;
  /** Forgets every vote of that identity. */
  forgetOf(identity: string): Promise<void>;
}
