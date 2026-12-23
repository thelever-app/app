import type { InMemoryDilemmaCatalog, InMemoryDilemmaStatus } from '@thelever-app/game/in-memory';
import {
  type AccountEmails,
  BLOCK_LABEL,
  GetBlockingIssuesUseCase,
  GetModerationNoticesUseCase,
  GetUndecidedIssuesUseCase,
  type ModeratedDilemmas,
  ReadDecisionUseCase,
  ReadUnblockUseCase,
  type RejectionReasons,
  ReceiveDilemmaReportUseCase,
  ReceiveIllegalContentNoticeUseCase,
  ReceiveNicknameReportUseCase,
  SeeModerationNoticeUseCase,
  SendIssueEventUseCase,
  UNBLOCK_LABEL,
} from '@thelever-app/moderation';
import {
  InMemoryAccountEmails,
  InMemoryIssueRepository,
  InMemoryIssueTracker,
  InMemoryMailer,
  InMemoryModerationNoticeRepository,
  InMemoryOutbox,
  LanguageTagFactsTranslator,
} from '@thelever-app/moderation/in-memory';
import type {
  IssueRepository,
  ModeratedNicknames,
  ModerationNoticeRepository,
  Outbox,
} from '@thelever-app/moderation';

/** Test data: what the team writes when it closes an issue, the facts and the rule. */
export const TEAM_REASONS =
  'Hechos: Lo hemos revisado y el contenido no cumple las normas.\nRegla: 4.2';
/** Test data: the section of the terms of use the team applies. */
export const TEAM_RULE = '4.2';

/**
 * The dilemmas of the tests as Moderation sees them, in the catalog Game plays from in the
 * application: a link of the public web points to the dilemma of the tests of that number. The
 * dilemmas players create, which the test catalog does not have, are those of Dilemmas.
 */
export class ModerationOfTheTestCatalog implements ModeratedDilemmas {
  readonly #catalog: InMemoryDilemmaCatalog;
  readonly #ids: readonly string[];
  readonly #texts: Map<string, string>;
  readonly #before = new Map<string, InMemoryDilemmaStatus>();
  readonly #created: ModeratedDilemmas | undefined;

  constructor(
    catalog: InMemoryDilemmaCatalog,
    dilemmas: readonly { readonly dilemmaId: string; readonly text: string }[],
    created?: ModeratedDilemmas,
  ) {
    this.#catalog = catalog;
    this.#ids = dilemmas.map(({ dilemmaId }) => dilemmaId);
    this.#texts = new Map(dilemmas.map(({ dilemmaId, text }) => [dilemmaId, text]));
    this.#created = created;
  }

  /** The dilemmas a player created, which only Dilemmas has. */
  #createdOne(dilemmaId: string): ModeratedDilemmas | undefined {
    if (!this.#created || this.#texts.has(dilemmaId)) return undefined;
    try {
      this.#catalog.statusOf(dilemmaId);
      return undefined;
    } catch {
      return this.#created;
    }
  }

  async approve(dilemmaId: string, version: number): Promise<boolean> {
    return (await this.#createdOne(dilemmaId)?.approve(dilemmaId, version)) ?? false;
  }

  async reject(dilemmaId: string, version: number, reasons: RejectionReasons): Promise<boolean> {
    return (await this.#createdOne(dilemmaId)?.reject(dilemmaId, version, reasons)) ?? false;
  }

  async blockCreatorOf(dilemmaId: string, reasons: RejectionReasons): Promise<string | null> {
    return (await this.#createdOne(dilemmaId)?.blockCreatorOf(dilemmaId, reasons)) ?? null;
  }

  async unblockCreator(identity: string): Promise<void> {
    await this.#created?.unblockCreator(identity);
  }

  /** Learns the text of a dilemma made up by a scenario, such as a daily dilemma, to tell it. */
  learn(dilemmaId: string, text: string): void {
    this.#texts.set(dilemmaId, text);
  }

  /** The link of the public web to that dilemma of the tests, as a person would paste it. */
  linkTo(dilemmaId: string): string {
    return `https://thelever.test/es/test/dilema-${this.#ids.indexOf(dilemmaId) + 1}`;
  }

  async dilemmaOf(reference: string): Promise<string | null> {
    const number = /-(\d+)$/.exec(reference.trim())?.[1];
    return (number && this.#ids[Number(number) - 1]) || null;
  }

  /** Each dilemma of the tests is a family of its own: they have no translations. */
  async familyOf(dilemmaId: string): Promise<readonly string[]> {
    return (await this.#createdOne(dilemmaId)?.familyOf(dilemmaId)) ?? [dilemmaId];
  }

  async textOf(dilemmaId: string): Promise<string | null> {
    const created = this.#createdOne(dilemmaId);
    if (created) return created.textOf(dilemmaId);
    return this.#texts.get(dilemmaId) ?? null;
  }

  async hide(dilemmaId: string): Promise<void> {
    const created = this.#createdOne(dilemmaId);
    if (created) return created.hide(dilemmaId);
    if (this.#before.has(dilemmaId)) return;
    this.#before.set(dilemmaId, this.#catalog.statusOf(dilemmaId));
    this.#catalog.changeStatus(dilemmaId, 'hidden-by-reports');
  }

  async restore(dilemmaId: string): Promise<void> {
    const created = this.#createdOne(dilemmaId);
    if (created) return created.restore(dilemmaId);
    const before = this.#before.get(dilemmaId);
    if (before === undefined) return;
    this.#before.delete(dilemmaId);
    this.#catalog.changeStatus(dilemmaId, before);
  }

  async withdraw(dilemmaId: string, reasons: RejectionReasons): Promise<void> {
    const created = this.#createdOne(dilemmaId);
    if (created) return created.withdraw(dilemmaId, reasons);
    this.#catalog.changeStatus(dilemmaId, 'withdrawn');
  }
}

/** The labels that block the creator of a dilemma with the decision on it, and unblock them. */
export { BLOCK_LABEL, UNBLOCK_LABEL };

/** An issue of the moderation repository, as the drivers find one. */
interface IssueOfTheTests {
  readonly number: number;
  readonly body: string;
  readonly labels: readonly string[];
  readonly closed: boolean;
}

function isAbout({ body }: IssueOfTheTests, dilemmaId: string): boolean {
  return body.includes(`\`${dilemmaId}\``) || body.includes(`'${dilemmaId}'`);
}

/** The last issue of that dilemma the team has not decided: one closed waits for nothing. */
export function lastUndecidedOf(
  issues: readonly IssueOfTheTests[],
  dilemmaId: string,
): IssueOfTheTests | undefined {
  return issues.findLast((issue) => !issue.closed && isAbout(issue, dilemmaId));
}

/** The issue of that dilemma whose decision blocked its creator. */
export function issueThatBlocks(
  issues: readonly IssueOfTheTests[],
  dilemmaId: string,
): IssueOfTheTests {
  const issue = issues.findLast(
    (candidate) => candidate.labels.includes(BLOCK_LABEL) && isAbout(candidate, dilemmaId),
  );
  if (!issue) throw new Error(`No issue of ${dilemmaId} blocked its creator`);
  return issue;
}

/** Where Moderation keeps what it receives: in memory unless the test gives its database. */
export interface ModerationStorage {
  readonly issues: IssueRepository;
  readonly outbox: Outbox;
  readonly notices: ModerationNoticeRepository;
}

/**
 * The Moderation context with a fake repository, inbox and translator, on the storage given or in
 * memory. Each event and each decision of the job runs through `runCommand`.
 */
export function moderationInMemory({
  dilemmas,
  nicknames,
  idPrefix = 'moderation',
  clock,
  storage,
  tracker = new InMemoryIssueTracker(),
  mailer = new InMemoryMailer(),
  accounts = new InMemoryAccountEmails(),
  runCommand = (command) => command(),
}: {
  readonly dilemmas: ModeratedDilemmas;
  readonly nicknames: ModeratedNicknames;
  readonly idPrefix?: string;
  readonly clock: { now(): Date };
  readonly storage?: ModerationStorage;
  readonly tracker?: InMemoryIssueTracker;
  readonly mailer?: InMemoryMailer;
  /** The emails of the accounts, which the decisions on what a player created are written to. */
  readonly accounts?: AccountEmails;
  readonly runCommand?: <T>(command: () => Promise<T>) => Promise<T>;
}) {
  let next = 1;
  const idGenerator = { generate: () => `${idPrefix}-${next++}` };
  const issues = storage?.issues ?? new InMemoryIssueRepository();
  const outbox = storage?.outbox ?? new InMemoryOutbox();
  const notices = storage?.notices ?? new InMemoryModerationNoticeRepository();
  const ports = { issues, outbox, dilemmas, nicknames, idGenerator, clock };
  const send = new SendIssueEventUseCase({
    issues,
    outbox,
    tracker,
    mailer,
    dilemmas,
    accounts,
  });
  const read = new ReadDecisionUseCase({
    issues,
    outbox,
    tracker,
    dilemmas,
    nicknames,
    notices,
    translator: new LanguageTagFactsTranslator(),
    idGenerator,
    clock,
  });
  const undecided = new GetUndecidedIssuesUseCase(issues);
  const blocking = new GetBlockingIssuesUseCase(issues);
  const unblock = new ReadUnblockUseCase({ issues, tracker, dilemmas });
  return {
    issues,
    outbox,
    idGenerator,
    notices,
    tracker,
    mailer,
    receiveDilemmaReport: new ReceiveDilemmaReportUseCase(ports),
    receiveNicknameReport: new ReceiveNicknameReportUseCase(ports),
    receiveIllegalContentNotice: new ReceiveIllegalContentNoticeUseCase(ports),
    getNotices: new GetModerationNoticesUseCase(notices),
    seeNotice: new SeeModerationNoticeUseCase(notices, clock),
    /** One run of the job: the outbox, the decisions, and the outbox again for their emails. */
    async sync(): Promise<void> {
      while (await runCommand(() => send.execute())) {
        // One more event.
      }
      const blocked = await blocking.execute();
      for (const issueId of await undecided.execute()) {
        await runCommand(() => read.execute(issueId));
      }
      for (const issueId of blocked) await runCommand(() => unblock.execute(issueId));
      while (await runCommand(() => send.execute())) {
        // One more event.
      }
    },
  };
}
