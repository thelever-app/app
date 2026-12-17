/** The reports of dilemmas, which Moderation keeps. */
export interface ReportedDilemmas {
  /** Whether a player ever reported any of those dilemmas. */
  anyReported(dilemmaIds: readonly string[]): Promise<boolean>;
}
