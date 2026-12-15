import type { WorldNicknameReport, WorldNicknameReports } from '@thelever-app/dilemmas';
import type {
  NicknameReportReason as ModerationNicknameReportReason,
  ReceiveNicknameReport,
} from '@thelever-app/moderation/published';

/** Each reason of the world ranking as Moderation names it. */
const MODERATION_REASONS: Readonly<
  Record<WorldNicknameReport['reason'], ModerationNicknameReportReason>
> = {
  offensive: 'offensive',
  impersonation: 'impersonation',
  illegal: 'illegal',
  other: 'other',
};

/**
 * The anticorruption layer between Dilemas and Moderation for the reports of world nicknames:
 * hands Moderation, through the command it publishes, who goes by the nickname and who reports it,
 * as it does with the nicknames of the rooms.
 */
export class ModerationWorldNicknameReports implements WorldNicknameReports {
  readonly #receiveNicknameReport: ReceiveNicknameReport;

  constructor(receiveNicknameReport: ReceiveNicknameReport) {
    this.#receiveNicknameReport = receiveNicknameReport;
  }

  async report({
    nickname,
    owner,
    reason,
    comment,
    identity,
    at,
  }: WorldNicknameReport): Promise<void> {
    await this.#receiveNicknameReport.execute({
      nickname,
      owner,
      reason: MODERATION_REASONS[reason],
      comment,
      identity,
      reportedAt: at,
    });
  }
}
