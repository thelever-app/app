import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';

/**
 * The world points of a player in a daily dilemma (glossary, «Puntos mundiales»): those of their
 * prediction of the world, from 0 to 100, fixed when that day ends everywhere. They never tell what
 * the player voted.
 */
export interface WorldPoints {
  readonly identity: string;
  readonly day: string;
  readonly ambience: DailyAmbience;
  readonly points: number;
}

export interface WorldPointsRepository {
  /** Keeps each of them, unless that identity already has points of that day and ambience: the first ones stay. */
  keep(points: readonly WorldPoints[]): Promise<void>;
  /** Every world points of that identity it keeps, by day. */
  findOf(identity: string): Promise<WorldPoints[]>;
  /** Forgets the world points of the days before that one, of every identity. */
  forgetDaysBefore(day: string): Promise<void>;
  /** Forgets every world points of that identity. */
  forgetOf(identity: string): Promise<void>;
}
