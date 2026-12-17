import type { IssueRepository } from '../ports/issue-repository.port.ts';

/** How another context asks whether a player ever reported a dilemma. */
export interface AnyDilemmaReported {
  execute(dilemmaIds: readonly string[]): Promise<boolean>;
}

/** Whether a player ever reported any of those dilemmas: its reports are kept for 3 years. */
export class AnyDilemmaReportedUseCase implements AnyDilemmaReported {
  readonly #issues: IssueRepository;

  constructor(issues: IssueRepository) {
    this.#issues = issues;
  }

  async execute(dilemmaIds: readonly string[]): Promise<boolean> {
    if (dilemmaIds.length === 0) return false;
    return this.#issues.anyDilemmaReported(dilemmaIds);
  }
}
