import type { IssueRepository } from '../ports/issue-repository.port.ts';
import type { ModerationNoticeRepository } from '../ports/moderation-notice-repository.port.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: what the device reported is of the account, which gets the
 * decisions still to come, and the notices the device has not seen. The rest stays with the
 * identity of the device, which the account keeps as its own.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #issues: IssueRepository;
  readonly #notices: ModerationNoticeRepository;

  constructor({
    issues,
    notices,
  }: {
    readonly issues: IssueRepository;
    readonly notices: ModerationNoticeRepository;
  }) {
    this.#issues = issues;
    this.#notices = notices;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    for (const issue of await this.#issues.involving(from)) {
      issue.relink(from, into);
      await this.#issues.save(issue);
    }
    for (const notice of await this.#notices.unseenOf(from)) {
      await this.#notices.save(notice.passedTo(into));
    }
  }
}
