/** What a player asks the automatic filter for: the preview of a dilemma, or saving one. */
export type DailyRequestKind = 'preview' | 'save';

/**
 * How many previews and saves each player asked for on each day (UTC), kept only for the day in
 * progress: the daily limit counts them in every instance of the server.
 */
export interface DailyRequests {
  /**
   * Counts one more request of that kind of the player on that day (`YYYY-MM-DD`) unless they
   * already asked for `limit`; whether it counted it.
   */
  take(identity: string, kind: DailyRequestKind, day: string, limit: number): Promise<boolean>;
  /** Forgets the requests of the days before that one; how many players and kinds it forgot. */
  forgetBefore(day: string): Promise<number>;
  forgetOf(identity: string): Promise<void>;
}
