import type { IssueRepository } from '../ports/issue-repository.port.ts';

/** The issues that keep a creator blocked, for the job to read whether the team unblocked them. */
export class GetBlockingIssuesUseCase {
  readonly #issues: IssueRepository;

  constructor(issues: IssueRepository) {
    this.#issues = issues;
  }

  async execute(): Promise<string[]> {
    return (await this.#issues.blockingACreator()).map(({ id }) => id);
  }
}
