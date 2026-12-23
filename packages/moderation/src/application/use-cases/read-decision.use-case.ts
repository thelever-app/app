import type { Issue } from '../../domain/entities/issue.ts';
import { ModerationNotice, type NoticeSubject } from '../../domain/entities/moderation-notice.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { Outcome } from '../../domain/vos/decision.vo.ts';
import type { IssueContent } from '../../domain/vos/issue-content.vo.ts';
import type { ReportReason } from '../../domain/vos/report-reason.vo.ts';
import type { FactsTranslator } from '../ports/facts-translator.port.ts';
import type { IssueRepository } from '../ports/issue-repository.port.ts';
import type { IssueTracker, TrackedIssue } from '../ports/issue-tracker.port.ts';
import type { ModeratedDilemmas, RejectionReasons } from '../ports/moderated-dilemmas.port.ts';
import type { ModeratedNicknames } from '../ports/moderated-nicknames.port.ts';
import type { ModerationNoticeRepository } from '../ports/moderation-notice-repository.port.ts';
import type { Outbox } from '../ports/outbox.port.ts';
import {
  type DecisionProblem,
  NOBODY_BLOCKED_COMMENT,
  PROBLEM_COMMENTS,
} from '../texts/issue-texts.ts';

/** The labels of a decision, and what each decides (glossary: withdraw, restore and keep). */
export const DECISION_LABELS: Readonly<Record<string, Outcome>> = {
  withdraw: 'withdrawn',
  restore: 'kept',
  keep: 'kept',
  approve: 'kept',
  reject: 'withdrawn',
};

/** The label that, with the one that withdraws or rejects a dilemma, blocks who created it. */
export const BLOCK_LABEL = 'block';

/** What a moderation notice of a report is about. */
type ReportedContent = Extract<NoticeSubject, { readonly kind: 'report' }>['content'];

const FACTS = /^\s*Hechos:\s*([\s\S]*?)\s*^\s*Regla:\s*(.+?)\s*$/im;

/** What the team decided when it closed the issue, or why the job cannot tell. */
export function decisionIn(tracked: TrackedIssue):
  | {
      readonly outcome: Outcome;
      readonly blocks: boolean;
      readonly facts: string;
      readonly rule: string;
    }
  | DecisionProblem {
  const outcomes = tracked.labels.flatMap((label) => {
    const outcome = DECISION_LABELS[label];
    return outcome ? [outcome] : [];
  });
  const blocks = tracked.labels.includes(BLOCK_LABEL);
  if (outcomes.length > 1) return 'several-decisions';
  const [outcome] = outcomes;
  if (blocks && outcome !== 'withdrawn') return 'block-without-breach';
  if (!outcome) return 'no-decision';
  // The last comment with the reasons: a later one corrects an earlier one.
  for (const comment of [...tracked.comments].reverse()) {
    const match = FACTS.exec(comment);
    const facts = match?.[1]?.trim();
    const rule = match?.[2]?.trim();
    if (facts && rule) return { outcome, blocks, facts, rule };
  }
  return 'no-reasons';
}

/** Why a decision the job can read cannot be applied to that content, if so. */
function problemWith(
  content: IssueContent,
  { outcome, blocks }: { readonly outcome: Outcome; readonly blocks: boolean },
): DecisionProblem | null {
  if (content.kind === 'reference' && outcome === 'withdrawn') return 'nothing-to-withdraw';
  if (content.kind === 'nickname' && blocks) return 'nobody-to-block';
  return null;
}

/**
 * The reason of the first report of each reporter, and when they made it; who deleted their data
 * is told nothing.
 */
function firstReports(issue: Issue): Map<string, { reason: ReportReason; reportedAt: Date }> {
  const { dilemmaReports, nicknameReports } = issue.toSnapshot();
  const first = new Map<string, { reason: ReportReason; reportedAt: Date }>();
  for (const { identity, reason, reportedAt } of [...dilemmaReports, ...nicknameReports]) {
    if (identity === null) continue;
    const known = first.get(identity);
    if (!known || reportedAt < known.reportedAt) first.set(identity, { reason, reportedAt });
  }
  return first;
}

/**
 * The reason most reported the nickname for, the first one on a tie; a notice of the web form
 * says it is illegal.
 */
function mostReported(issue: Issue): ReportReason {
  const { nicknameReports, notices } = issue.toSnapshot();
  const counts = new Map<ReportReason, number>();
  for (const reason of [
    ...nicknameReports.map(({ reason }) => reason),
    ...notices.map((): ReportReason => 'illegal'),
  ]) {
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return [...counts].reduce((most, entry) => (entry[1] > most[1] ? entry : most))[0];
}

/**
 * Reads, in the moderation repository, the decision of the team on one issue it has not decided
 * yet, and applies it: the dilemma leaves new games or comes back, the nickname leaves the rooms,
 * whoever reported and whoever the nickname is gets a moderation notice, and whoever sent a
 * notice with an email gets the decision there. With the decision, the team may block who created
 * the dilemma. An issue closed without a decision the job can read is opened again, with a comment
 * of what is missing.
 */
export class ReadDecisionUseCase {
  readonly #issues: IssueRepository;
  readonly #outbox: Outbox;
  readonly #tracker: IssueTracker;
  readonly #dilemmas: ModeratedDilemmas;
  readonly #nicknames: ModeratedNicknames;
  readonly #notices: ModerationNoticeRepository;
  readonly #translator: FactsTranslator;
  readonly #idGenerator: IdGenerator;
  readonly #clock: Clock;

  constructor(ports: {
    readonly issues: IssueRepository;
    readonly outbox: Outbox;
    readonly tracker: IssueTracker;
    readonly dilemmas: ModeratedDilemmas;
    readonly nicknames: ModeratedNicknames;
    readonly notices: ModerationNoticeRepository;
    readonly translator: FactsTranslator;
    readonly idGenerator: IdGenerator;
    readonly clock: Clock;
  }) {
    this.#issues = ports.issues;
    this.#outbox = ports.outbox;
    this.#tracker = ports.tracker;
    this.#dilemmas = ports.dilemmas;
    this.#nicknames = ports.nicknames;
    this.#notices = ports.notices;
    this.#translator = ports.translator;
    this.#idGenerator = ports.idGenerator;
    this.#clock = ports.clock;
  }

  async execute(issueId: string): Promise<void> {
    const issue = await this.#issues.findById(issueId);
    if (!issue || issue.decision || issue.number === null) return;
    const tracked = await this.#tracker.read(issue.number);
    if (!tracked.closed) return;
    const found = decisionIn(tracked);
    // A notice that points to no dilemma has nothing the job can withdraw.
    const read = typeof found === 'string' ? found : (problemWith(issue.content, found) ?? found);
    if (typeof read === 'string') {
      await this.#tracker.comment(issue.number, PROBLEM_COMMENTS[read]);
      await this.#tracker.reopen(issue.number);
      return;
    }
    const decidedAt = this.#clock.now();
    const { outcome, blocks, facts, rule } = read;
    const translatedFacts = await this.#translator.translate(facts);
    const decision = { outcome, facts, rule, translatedFacts, decidedAt };
    const reasons = { facts: translatedFacts, rule, decidedAt };
    const { content, hidden } = issue;
    if (content.kind === 'dilemma-review') {
      const { dilemmaId, version } = content;
      const stillWaiting =
        decision.outcome === 'kept'
          ? await this.#dilemmas.approve(dilemmaId, version)
          : await this.#dilemmas.reject(dilemmaId, version, reasons);
      issue.decide(decision, {
        stillWaiting,
        blockedCreator: blocks ? await this.#block(issue.number, dilemmaId, reasons) : null,
      });
      await this.#issues.save(issue);
      await this.#outbox.add(issue.id, issue.pullEvents());
      return;
    }

    let blockedCreator: string | null = null;
    let reported: ReportedContent | null = null;
    switch (content.kind) {
      case 'dilemma': {
        if (decision.outcome === 'withdrawn') {
          await this.#dilemmas.withdraw(content.dilemmaId, reasons);
          if (blocks) {
            blockedCreator = await this.#block(issue.number, content.dilemmaId, reasons);
          }
        } else if (hidden && !(await this.#hiddenByAnother(content.dilemmaId))) {
          await this.#dilemmas.restore(content.dilemmaId);
        }
        const text = (await this.#dilemmas.textOf(content.dilemmaId)) ?? content.dilemmaId;
        reported = { kind: 'dilemma', text };
        break;
      }
      case 'nickname': {
        // Whoever deleted their data has no rooms nor screen left to withdraw it from.
        if (decision.outcome === 'withdrawn' && content.owner !== null) {
          await this.#nicknames.withdraw(content.owner, content.nickname);
          await this.#notices.save(
            ModerationNotice.create({
              id: this.#idGenerator.generate(),
              identity: content.owner,
              subject: {
                kind: 'nickname',
                nickname: content.nickname,
                reason: mostReported(issue),
                facts: decision.translatedFacts,
              },
              outcome: decision.outcome,
              rule: decision.rule,
              decidedAt,
            }),
          );
        }
        reported = { kind: 'nickname', nickname: content.nickname };
        break;
      }
      case 'reference':
        break;
    }
    issue.decide(decision, { blockedCreator });
    if (reported) {
      for (const [identity, { reason, reportedAt }] of firstReports(issue)) {
        await this.#notices.save(
          ModerationNotice.create({
            id: this.#idGenerator.generate(),
            identity,
            subject: { kind: 'report', content: reported, reason, reportedAt },
            outcome: decision.outcome,
            rule: decision.rule,
            decidedAt,
          }),
        );
      }
    }
    await this.#issues.save(issue);
    await this.#outbox.add(issue.id, issue.pullEvents());
  }

  /** Blocks who created the dilemma; says in the issue if there was nobody to block. */
  async #block(
    number: number,
    dilemmaId: string,
    reasons: RejectionReasons,
  ): Promise<string | null> {
    const blocked = await this.#dilemmas.blockCreatorOf(dilemmaId, reasons);
    if (blocked === null) await this.#tracker.comment(number, NOBODY_BLOCKED_COMMENT);
    return blocked;
  }

  /**
   * Whether the reports of another dilemma of its family, such as a translation, hide it too until
   * the team decides on them: restoring it would bring all of them back.
   */
  async #hiddenByAnother(dilemmaId: string): Promise<boolean> {
    for (const other of await this.#dilemmas.familyOf(dilemmaId)) {
      if (other === dilemmaId) continue;
      if ((await this.#issues.undecidedOf({ kind: 'dilemma', dilemmaId: other }))?.hidden) {
        return true;
      }
    }
    return false;
  }
}
