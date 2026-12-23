import { ContentMismatchError } from '../errors/content-mismatch.error.ts';
import { IssueAlreadyDecidedError } from '../errors/issue-already-decided.error.ts';
import type { IssueEvent } from '../events/issue-event.ts';
import type { Decision } from '../vos/decision.vo.ts';
import type { IssueContent } from '../vos/issue-content.vo.ts';
import { DilemmaReport, type DilemmaReportSnapshot } from './dilemma-report.ts';
import { FilterFlag, type FilterFlagSnapshot } from './filter-flag.ts';
import {
  IllegalContentNotice,
  type IllegalContentNoticeSnapshot,
} from './illegal-content-notice.ts';
import { NicknameReport, type NicknameReportSnapshot } from './nickname-report.ts';

/**
 * How many different players hide a dilemma from new games by reporting it (glossary, «Umbral de
 * reportes»; «Umbrales de exploración y moderación»).
 */
export const REPORT_THRESHOLD = 3;

/**
 * What reaches an issue: a report of a player, a notice of anyone, or a version of a dilemma of a
 * player that waits for a person.
 */
export type Entry = DilemmaReport | NicknameReport | IllegalContentNotice | FilterFlag;

export interface IssueSnapshot {
  readonly id: string;
  readonly content: IssueContent;
  /** Its number in the moderation repository, once the issue is there. */
  readonly number: number | null;
  readonly openedAt: Date;
  /** Whether the reports hid the dilemma from new games until the team decides. */
  readonly hidden: boolean;
  readonly decision: Decision | null;
  /** The creator the team blocked with the decision, until it unblocks them. */
  readonly blockedCreator: string | null;
  readonly dilemmaReports: readonly DilemmaReportSnapshot[];
  readonly nicknameReports: readonly NicknameReportSnapshot[];
  readonly notices: readonly IllegalContentNoticeSnapshot[];
  readonly filterFlags: readonly FilterFlagSnapshot[];
}

/**
 * The issue of a content in the moderation repository (glossary, «Repo moderation»): every
 * report and notice of that content until the team decides, and the decision. A report of the
 * same content after the decision opens another issue.
 */
export class Issue {
  readonly #id: string;
  #content: IssueContent;
  readonly #openedAt: Date;
  #number: number | null;
  #hidden: boolean;
  #decision: Decision | null;
  #blockedCreator: string | null;
  readonly #dilemmaReports: DilemmaReport[];
  readonly #nicknameReports: NicknameReport[];
  readonly #notices: IllegalContentNotice[];
  readonly #filterFlags: FilterFlag[];
  #events: IssueEvent[] = [];

  private constructor(snapshot: IssueSnapshot) {
    this.#id = snapshot.id;
    this.#content = snapshot.content;
    this.#openedAt = snapshot.openedAt;
    this.#number = snapshot.number;
    this.#hidden = snapshot.hidden;
    this.#decision = snapshot.decision;
    this.#blockedCreator = snapshot.blockedCreator;
    this.#dilemmaReports = snapshot.dilemmaReports.map((report) =>
      DilemmaReport.fromSnapshot(report),
    );
    this.#nicknameReports = snapshot.nicknameReports.map((report) =>
      NicknameReport.fromSnapshot(report),
    );
    this.#notices = snapshot.notices.map((notice) => IllegalContentNotice.fromSnapshot(notice));
    this.#filterFlags = snapshot.filterFlags.map((flag) => FilterFlag.fromSnapshot(flag));
  }

  /** The issue of a content nobody reported since its last decision, with what reached it first. */
  static openWith(id: string, content: IssueContent, first: Entry, at: Date): Issue {
    const issue = new Issue({
      id,
      content,
      number: null,
      openedAt: at,
      hidden: false,
      decision: null,
      blockedCreator: null,
      dilemmaReports: [],
      nicknameReports: [],
      notices: [],
      filterFlags: [],
    });
    issue.#add(first, 'opened');
    return issue;
  }

  static fromSnapshot(snapshot: IssueSnapshot): Issue {
    return new Issue(snapshot);
  }

  get id(): string {
    return this.#id;
  }

  get content(): IssueContent {
    return this.#content;
  }

  get number(): number | null {
    return this.#number;
  }

  get hidden(): boolean {
    return this.#hidden;
  }

  get decision(): Decision | null {
    return this.#decision;
  }

  get blockedCreator(): string | null {
    return this.#blockedCreator;
  }

  /**
   * A later report or notice of the same content; enough reports hide a dilemma. A player reports a
   * nickname once: another report of theirs adds nothing.
   */
  receive(entry: Entry): void {
    if (this.#decision) throw new IssueAlreadyDecidedError(this.#id);
    this.#add(entry, 'received');
    if (
      this.#content.kind === 'dilemma' &&
      !this.#hidden &&
      this.#differentReporters() >= REPORT_THRESHOLD
    ) {
      this.#hidden = true;
      this.#events.push({ type: 'hidden' });
    }
  }

  /** The issue is in the moderation repository with that number. */
  numbered(number: number): void {
    this.#number = number;
  }

  /**
   * The team decides. The creator of a doubtful dilemma hears of it only if the version was still
   * waiting for it: not once they discarded it, edited it again or deleted the dilemma. One that
   * waited twice for the same version, as its creator cancelled the publication and asked for it
   * again, hears once. With the decision, the team may block that creator.
   */
  decide(
    decision: Decision,
    {
      stillWaiting = true,
      blockedCreator = null,
    }: { readonly stillWaiting?: boolean; readonly blockedCreator?: string | null } = {},
  ): void {
    if (this.#decision) throw new IssueAlreadyDecidedError(this.#id);
    this.#decision = decision;
    this.#blockedCreator = blockedCreator;
    for (const notice of this.#notices) {
      if (notice.email !== null) this.#events.push({ type: 'decided', entryId: notice.id });
    }
    const last = this.#filterFlags.at(-1);
    if (stillWaiting && last && last.identity !== null) {
      this.#events.push({ type: 'decided', entryId: last.id });
    }
  }

  /** The team lets the creator it blocked with this decision create again. */
  unblockCreator(): void {
    this.#blockedCreator = null;
  }

  /**
   * The players who reported it, once each, in the order they first did: the decision goes to
   * them. Who deleted their data is no longer among them.
   */
  reporters(): string[] {
    return [
      ...new Set(
        [...this.#dilemmaReports, ...this.#nicknameReports].flatMap(({ identity }) =>
          identity === null ? [] : [identity],
        ),
      ),
    ];
  }

  /**
   * Whether anything of the identity is in the issue: a report, a notice, its nickname, a dilemma of
   * theirs in review or that the team blocked them.
   */
  involves(identity: string): boolean {
    return (
      this.#blockedCreator === identity ||
      (this.#content.kind === 'nickname' && this.#content.owner === identity) ||
      [
        ...this.#dilemmaReports,
        ...this.#nicknameReports,
        ...this.#notices,
        ...this.#filterFlags,
      ].some((entry) => entry.identity === identity) ||
      this.#nicknameReports.some((report) => report.toSnapshot().owner === identity)
    );
  }

  /**
   * A device signs in to an account: what the device reported is of the account, and the decision
   * goes to it.
   */
  relink(from: string, into: string): void {
    this.#dilemmaReports.splice(
      0,
      this.#dilemmaReports.length,
      ...this.#dilemmaReports.map((report) => report.relinked(from, into)),
    );
    this.#nicknameReports.splice(
      0,
      this.#nicknameReports.length,
      ...this.#nicknameReports.map((report) => report.relinked(from, into)),
    );
    this.#filterFlags.splice(
      0,
      this.#filterFlags.length,
      ...this.#filterFlags.map((flag) => flag.relinked(from, into)),
    );
  }

  /**
   * The data of the identity are deleted: the issue keeps its reports, notices and decision, which
   * must hold for 3 years, without them. Their reports count still as one player each.
   */
  unlink(identity: string): void {
    if (this.#content.kind === 'nickname' && this.#content.owner === identity) {
      this.#content = { ...this.#content, owner: null };
    }
    if (this.#blockedCreator === identity) this.#blockedCreator = null;
    this.#dilemmaReports.splice(
      0,
      this.#dilemmaReports.length,
      ...this.#dilemmaReports.map((report) => report.unlinked(identity)),
    );
    this.#nicknameReports.splice(
      0,
      this.#nicknameReports.length,
      ...this.#nicknameReports.map((report) => report.unlinked(identity)),
    );
    this.#notices.splice(
      0,
      this.#notices.length,
      ...this.#notices.map((notice) => notice.unlinked(identity)),
    );
    this.#filterFlags.splice(
      0,
      this.#filterFlags.length,
      ...this.#filterFlags.map((flag) => flag.unlinked(identity)),
    );
  }

  /** Each player who reported the dilemma once; a report whose player deleted their data, as one more. */
  #differentReporters(): number {
    const identities = this.#dilemmaReports.map(({ identity }) => identity);
    return (
      new Set(identities.filter((identity) => identity !== null)).size +
      identities.filter((identity) => identity === null).length
    );
  }

  pullEvents(): IssueEvent[] {
    const events = this.#events;
    this.#events = [];
    return events;
  }

  toSnapshot(): IssueSnapshot {
    return {
      id: this.#id,
      content: this.#content,
      number: this.#number,
      openedAt: this.#openedAt,
      hidden: this.#hidden,
      decision: this.#decision,
      blockedCreator: this.#blockedCreator,
      dilemmaReports: this.#dilemmaReports.map((report) => report.toSnapshot()),
      nicknameReports: this.#nicknameReports.map((report) => report.toSnapshot()),
      notices: this.#notices.map((notice) => notice.toSnapshot()),
      filterFlags: this.#filterFlags.map((flag) => flag.toSnapshot()),
    };
  }

  #add(entry: Entry, type: 'opened' | 'received'): void {
    const content = this.#content;
    if (entry instanceof DilemmaReport) {
      if (content.kind !== 'dilemma' || content.dilemmaId !== entry.dilemmaId) {
        throw new ContentMismatchError(this.#id, entry.id);
      }
      this.#dilemmaReports.push(entry);
    } else if (entry instanceof NicknameReport) {
      const { nickname, owner } = entry.toSnapshot();
      if (content.kind !== 'nickname' || content.nickname !== nickname || content.owner !== owner) {
        throw new ContentMismatchError(this.#id, entry.id);
      }
      if (this.#nicknameReports.some(({ identity }) => identity === entry.identity)) return;
      this.#nicknameReports.push(entry);
    } else if (entry instanceof FilterFlag) {
      if (
        content.kind !== 'dilemma-review' ||
        content.dilemmaId !== entry.dilemmaId ||
        content.version !== entry.version
      ) {
        throw new ContentMismatchError(this.#id, entry.id);
      }
      this.#filterFlags.push(entry);
    } else {
      this.#notices.push(entry);
    }
    this.#events.push({ type, entryId: entry.id });
    if (entry instanceof IllegalContentNotice && entry.email !== null) {
      this.#events.push({ type: 'acknowledged', entryId: entry.id });
    }
  }
}
