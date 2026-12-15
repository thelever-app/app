/** Why a player reports a world nickname: the same reasons as any other nickname. */
export const WORLD_NICKNAME_REPORT_REASONS = [
  'offensive',
  'impersonation',
  'illegal',
  'other',
] as const;
export type WorldNicknameReportReason = (typeof WORLD_NICKNAME_REPORT_REASONS)[number];

/** A report of a world nickname, as the world ranking hands it to Moderation. */
export interface WorldNicknameReport {
  readonly nickname: string;
  /** Who goes by it, because the team may withdraw it and tell them why. */
  readonly owner: string;
  readonly reason: WorldNicknameReportReason;
  readonly comment: string | null;
  /** Who reports it, for the decision to go back to them. */
  readonly identity: string;
  readonly at: Date;
}

/** How the Dilemmas context hands the reports of world nicknames to the Moderation context. */
export interface WorldNicknameReports {
  report(report: WorldNicknameReport): Promise<void>;
}
