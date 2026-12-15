import type {
  WorldNicknameReport,
  WorldNicknameReports,
} from '../../application/ports/world-nickname-reports.port.ts';

/** Keeps the reports of world nicknames it is handed, for the tests to see. */
export class RecordingWorldNicknameReports implements WorldNicknameReports {
  readonly #reports: WorldNicknameReport[] = [];

  async report(report: WorldNicknameReport): Promise<void> {
    this.#reports.push(report);
  }

  reports(): readonly WorldNicknameReport[] {
    return [...this.#reports];
  }
}
