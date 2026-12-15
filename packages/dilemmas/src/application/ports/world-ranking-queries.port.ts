import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';

/** Where an identity stands in a week of the world ranking: those with the same points share it. */
export interface WorldStanding {
  readonly identity: string;
  readonly place: number;
  readonly points: number;
}

/** How the world ranking reads a week from the world points it keeps. */
export interface WorldRankingQueries {
  /**
   * The week of the ambience that starts on that Monday: how many have points in it, those whose
   * place is up to `upTo`, by place, and where that identity stands, if it has points in it.
   */
  standings(query: {
    readonly ambience: DailyAmbience;
    readonly week: string;
    readonly identity: string;
    readonly upTo: number;
  }): Promise<{
    readonly players: number;
    readonly first: readonly WorldStanding[];
    readonly mine: WorldStanding | null;
  }>;
}
