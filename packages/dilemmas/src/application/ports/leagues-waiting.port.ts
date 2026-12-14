/** The leagues of Game that are waiting for a player to answer the daily dilemma. */
export interface LeaguesWaiting {
  /**
   * The name of a league of that identity with a daily dilemma it has not answered on its day now,
   * the one it last answered in first; none if no league waits for it.
   */
  waitingFor(identity: string): Promise<string | undefined>;
}
