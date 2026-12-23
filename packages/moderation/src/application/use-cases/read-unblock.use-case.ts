import type { IssueRepository } from '../ports/issue-repository.port.ts';
import type { IssueTracker } from '../ports/issue-tracker.port.ts';
import type { ModeratedDilemmas } from '../ports/moderated-dilemmas.port.ts';
import { UNBLOCKED_COMMENT } from '../texts/issue-texts.ts';

/** The label the team adds to the closed issue that blocked a creator, to let them create again. */
export const UNBLOCK_LABEL = 'unblock';

/**
 * Reads, in the moderation repository, whether the team unblocked the creator one issue blocked,
 * and lets them create again: whatever other issue blocked them too, since the block is one.
 */
export class ReadUnblockUseCase {
  readonly #issues: IssueRepository;
  readonly #tracker: IssueTracker;
  readonly #dilemmas: ModeratedDilemmas;

  constructor(ports: {
    readonly issues: IssueRepository;
    readonly tracker: IssueTracker;
    readonly dilemmas: ModeratedDilemmas;
  }) {
    this.#issues = ports.issues;
    this.#tracker = ports.tracker;
    this.#dilemmas = ports.dilemmas;
  }

  async execute(issueId: string): Promise<void> {
    const issue = await this.#issues.findById(issueId);
    const creator = issue?.blockedCreator;
    if (!issue || issue.number === null || !creator) return;
    const { labels } = await this.#tracker.read(issue.number);
    if (!labels.includes(UNBLOCK_LABEL)) return;
    await this.#dilemmas.unblockCreator(creator);
    for (const blocking of await this.#issues.involving(creator)) {
      if (blocking.blockedCreator !== creator) continue;
      blocking.unblockCreator();
      await this.#issues.save(blocking);
    }
    await this.#tracker.comment(issue.number, UNBLOCKED_COMMENT);
  }
}
