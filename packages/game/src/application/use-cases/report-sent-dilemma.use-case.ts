import { DilemmaNotInGameError } from '../../domain/errors/dilemma-not-in-game.error.ts';
import { InvalidReportLanguageError } from '../errors/invalid-report-language.error.ts';
import { InvalidReportReasonError } from '../errors/invalid-report-reason.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import { DILEMMA_LANGUAGES, type DilemmaLanguage } from '../../domain/vos/room-settings.vo.ts';
import {
  REPORT_REASONS,
  type DilemmaReports,
  type ReportReason,
} from '../ports/dilemma-reports.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';

export interface ReportSentDilemmaInput {
  readonly identity: string;
  readonly sentGameId: string;
  readonly dilemmaId: string;
  readonly reason: string;
  readonly comment?: string | null;
  /** The language the member read the dilemma in. */
  readonly language: string;
}

/**
 * A member reports a dilemma of the sent game to Moderation, once, as in a room. Reported as
 * offensive, they may then skip it.
 */
export class ReportSentDilemmaUseCase {
  readonly #repository: SentGameRepository;
  readonly #reports: DilemmaReports;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, reports: DilemmaReports, clock: Clock) {
    this.#repository = repository;
    this.#reports = reports;
    this.#clock = clock;
  }

  async execute({
    identity,
    sentGameId,
    dilemmaId,
    reason,
    comment,
    language,
  }: ReportSentDilemmaInput): Promise<void> {
    if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
      throw new InvalidReportReasonError(reason);
    }
    if (!(DILEMMA_LANGUAGES as readonly string[]).includes(language)) {
      throw new InvalidReportLanguageError(language);
    }
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const dilemma = game.dilemmas.find((played) => played.dilemmaId === dilemmaId);
    if (!dilemma) throw new DilemmaNotInGameError(dilemmaId);
    const at = this.#clock.now();
    game.recordReport(member.id, dilemmaId, reason === 'offensive', at);
    await this.#repository.save(game);
    await this.#reports.report({
      dilemmaId,
      version: dilemma.version,
      reason: reason as ReportReason,
      comment: comment?.trim() || null,
      language: language as DilemmaLanguage,
      identity,
      at,
    });
  }
}
