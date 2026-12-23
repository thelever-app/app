import type { Issue } from '../../domain/entities/issue.ts';
import type { IssueContent } from '../../domain/vos/issue-content.vo.ts';

/** Where the issues are kept, with their reports and notices. */
export interface IssueRepository {
  save(issue: Issue): Promise<void>;
  findById(id: string): Promise<Issue | undefined>;
  /**
   * The issue of the content the team has not decided on yet, if any: of the dilemma, or of the
   * nickname of that player. A reference opens an issue of its own every time.
   */
  undecidedOf(content: IssueContent): Promise<Issue | undefined>;
  /** The issues in the moderation repository the team has not decided on, the oldest first. */
  undecidedInRepository(): Promise<Issue[]>;
  /** The issues whose decision blocked a creator the team has not unblocked yet, the oldest first. */
  blockingACreator(): Promise<Issue[]>;
  /** How many notices that identity sent since then, to keep the web form from flooding the team. */
  noticesSentSince(identity: string, since: Date): Promise<number>;
  /**
   * The issues with anything of that identity, the oldest first: a report a notice or a dilemma
   * of theirs, their nickname, or that the team blocked them.
   */
  involving(identity: string): Promise<Issue[]>;
  /** Whether a player ever reported any of those dilemmas, decided or not. */
  anyDilemmaReported(dilemmaIds: readonly string[]): Promise<boolean>;
  /** The identities that sent notices with that email, to know whose a request by email is. */
  sendersWithEmail(email: string): Promise<string[]>;
}
