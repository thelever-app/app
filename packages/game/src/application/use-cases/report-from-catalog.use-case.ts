import type { Clock } from '../../domain/ports/clock.port.ts';
import { DILEMMA_LANGUAGES, type DilemmaLanguage } from '../../domain/vos/room-settings.vo.ts';
import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import { InvalidReportLanguageError } from '../errors/invalid-report-language.error.ts';
import { InvalidReportReasonError } from '../errors/invalid-report-reason.error.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import {
  REPORT_REASONS,
  type DilemmaReports,
  type ReportReason,
} from '../ports/dilemma-reports.port.ts';

export interface ReportFromCatalogInput {
  readonly identity: string;
  readonly dilemmaId: string;
  readonly reason: string;
  readonly comment?: string | null;
  /** The language the player read the dilemma in. */
  readonly language: string;
}

/**
 * From its detail in the catalog, a player reports a public dilemma they did not create to
 * Moderation, at its current version: the same dilemmas they can like from it. Moderation counts
 * different players, so a second report of the same player hides nothing more.
 */
export class ReportFromCatalogUseCase {
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #reports: DilemmaReports;
  readonly #clock: Clock;

  constructor(dilemmaCatalog: DilemmaCatalog, reports: DilemmaReports, clock: Clock) {
    this.#dilemmaCatalog = dilemmaCatalog;
    this.#reports = reports;
    this.#clock = clock;
  }

  async execute({
    identity,
    dilemmaId,
    reason,
    comment,
    language,
  }: ReportFromCatalogInput): Promise<void> {
    if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
      throw new InvalidReportReasonError(reason);
    }
    if (!(DILEMMA_LANGUAGES as readonly string[]).includes(language)) {
      throw new InvalidReportLanguageError(language);
    }
    if ((await this.#dilemmaCatalog.likeableFromCatalog(dilemmaId, identity)) === null) {
      throw new DilemmaNotFoundError(dilemmaId);
    }
    const [dilemma] = await this.#dilemmaCatalog.findOptionIds([dilemmaId]);
    if (!dilemma) throw new DilemmaNotFoundError(dilemmaId);
    await this.#reports.report({
      dilemmaId,
      version: dilemma.version,
      reason: reason as ReportReason,
      comment: comment?.trim() || null,
      language: language as DilemmaLanguage,
      identity,
      at: this.#clock.now(),
    });
  }
}
