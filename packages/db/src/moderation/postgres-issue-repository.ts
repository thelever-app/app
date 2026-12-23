import {
  Issue,
  type IssueContent,
  type IssueRepository,
  type IssueSnapshot,
} from '@thelever-app/moderation';
import { type Kysely, type Selectable, sql, type Transaction } from 'kysely';
import type { ModerationTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

type IssueRow = Selectable<ModerationTables['moderation_issues']>;

function contentOf(row: IssueRow): IssueContent {
  switch (row.content_kind) {
    case 'dilemma':
      return { kind: 'dilemma', dilemmaId: row.dilemma_id! };
    case 'nickname':
      return { kind: 'nickname', nickname: row.nickname!, owner: row.nickname_owner };
    case 'reference':
      return { kind: 'reference', reference: row.reference! };
    case 'dilemma-review':
      return {
        kind: 'dilemma-review',
        dilemmaId: row.reviewed_dilemma_id!,
        version: row.reviewed_version!,
      };
  }
}

/** The key that makes the commands on the undecided issue of a content wait for each other. */
function lockKeyOf(content: Exclude<IssueContent, { kind: 'reference' }>): string {
  switch (content.kind) {
    case 'dilemma':
      return `moderation dilemma ${content.dilemmaId}`;
    case 'nickname':
      return `moderation nickname ${content.owner} ${content.nickname}`;
    case 'dilemma-review':
      return `moderation dilemma-review ${content.dilemmaId} ${content.version}`;
  }
}

/**
 * The issues, one row each, with their reports, notices and filter flags in tables of their own. Saved in the
 * transaction of the command, with the outbox, so what the issue still has to tell is never lost
 * nor told twice. Nothing of an issue is ever deleted here: it is kept 3 years.
 *
 * Two commands may change an issue at once: a report while the job takes it to the repository or
 * reads its decision. What the commands change of the row only ever goes one way (a number, hidden,
 * a decision), so saving keeps what another command saved first. And the reports of one content wait
 * for each other, so the second sees the issue the first opened and counts its reporters.
 */
export class PostgresIssueRepository implements IssueRepository {
  readonly #db: Kysely<ModerationTables>;

  constructor(db: Kysely<ModerationTables>) {
    this.#db = db;
  }

  async save(issue: Issue): Promise<void> {
    const transaction = currentTransaction<ModerationTables>();
    if (transaction) await this.#save(transaction, issue.toSnapshot());
    else await this.#db.transaction().execute((trx) => this.#save(trx, issue.toSnapshot()));
  }

  async findById(id: string): Promise<Issue | undefined> {
    const [issue] = await this.#issues({ id });
    return issue;
  }

  async undecidedOf(content: IssueContent): Promise<Issue | undefined> {
    if (content.kind === 'reference') return undefined;
    // Until the transaction of the command ends.
    await sql`select pg_advisory_xact_lock(hashtextextended(${lockKeyOf(content)}, 0))`.execute(
      currentTransaction<ModerationTables>() ?? this.#db,
    );
    const [issue] = await this.#issues({ undecided: true, content });
    return issue;
  }

  async undecidedInRepository(): Promise<Issue[]> {
    return this.#issues({ undecided: true, numbered: true });
  }

  async blockingACreator(): Promise<Issue[]> {
    return this.#issues({ blocking: true });
  }

  async noticesSentSince(identity: string, since: Date): Promise<number> {
    const { count } = await (currentTransaction<ModerationTables>() ?? this.#db)
      .selectFrom('illegal_content_notices')
      .select((eb) => eb.fn.countAll<string>().as('count'))
      .where('identity', '=', identity)
      .where('sent_at', '>=', since)
      .executeTakeFirstOrThrow();
    return Number(count);
  }

  async involving(identity: string): Promise<Issue[]> {
    const db = currentTransaction<ModerationTables>() ?? this.#db;
    const rows = await db
      .selectFrom('moderation_issues')
      .select('id')
      .where((eb) =>
        eb.or([eb('nickname_owner', '=', identity), eb('blocked_creator', '=', identity)]),
      )
      .union(
        db.selectFrom('dilemma_reports').select('issue_id as id').where('identity', '=', identity),
      )
      .union(
        db
          .selectFrom('nickname_reports')
          .select('issue_id as id')
          .where((eb) => eb.or([eb('identity', '=', identity), eb('owner', '=', identity)])),
      )
      .union(
        db
          .selectFrom('illegal_content_notices')
          .select('issue_id as id')
          .where('identity', '=', identity),
      )
      .union(
        db.selectFrom('filter_flags').select('issue_id as id').where('identity', '=', identity),
      )
      .execute();
    if (rows.length === 0) return [];
    return this.#issues({ ids: rows.map(({ id }) => id) });
  }

  async anyDilemmaReported(dilemmaIds: readonly string[]): Promise<boolean> {
    if (dilemmaIds.length === 0) return false;
    const report = await (currentTransaction<ModerationTables>() ?? this.#db)
      .selectFrom('dilemma_reports')
      .select('id')
      .where('dilemma_id', 'in', dilemmaIds)
      .limit(1)
      .executeTakeFirst();
    return report !== undefined;
  }

  async sendersWithEmail(email: string): Promise<string[]> {
    const rows = await (currentTransaction<ModerationTables>() ?? this.#db)
      .selectFrom('illegal_content_notices')
      .select('identity')
      .distinct()
      .where(sql<string>`lower(email)`, '=', email.trim().toLowerCase())
      .where('identity', 'is not', null)
      .orderBy('identity')
      .execute();
    return rows.flatMap(({ identity }) => (identity === null ? [] : [identity]));
  }

  /** The issues that match, the oldest first, each with its reports, notices and filter flags. */
  async #issues(filter: {
    readonly id?: string;
    readonly ids?: readonly string[];
    readonly undecided?: boolean;
    readonly numbered?: boolean;
    readonly blocking?: boolean;
    readonly content?: Exclude<IssueContent, { kind: 'reference' }>;
  }): Promise<Issue[]> {
    const db = currentTransaction<ModerationTables>() ?? this.#db;
    let query = db.selectFrom('moderation_issues').selectAll();
    if (filter.id !== undefined) query = query.where('id', '=', filter.id);
    if (filter.ids !== undefined) query = query.where('id', 'in', filter.ids);
    if (filter.undecided) query = query.where('outcome', 'is', null);
    if (filter.numbered) query = query.where('number', 'is not', null);
    if (filter.blocking) query = query.where('blocked_creator', 'is not', null);
    const { content } = filter;
    if (content?.kind === 'dilemma') {
      query = query
        .where('content_kind', '=', 'dilemma')
        .where('dilemma_id', '=', content.dilemmaId);
    } else if (content?.kind === 'nickname') {
      query = query
        .where('content_kind', '=', 'nickname')
        .where('nickname', '=', content.nickname)
        .where('nickname_owner', content.owner === null ? 'is' : '=', content.owner);
    } else if (content?.kind === 'dilemma-review') {
      query = query
        .where('content_kind', '=', 'dilemma-review')
        .where('reviewed_dilemma_id', '=', content.dilemmaId)
        .where('reviewed_version', '=', content.version);
    }
    const rows = await query.orderBy('opened_at').orderBy('id').execute();
    if (rows.length === 0) return [];
    const ids = rows.map(({ id }) => id);
    const [dilemmaReports, nicknameReports, notices, filterFlags] = await Promise.all([
      db
        .selectFrom('dilemma_reports')
        .selectAll()
        .where('issue_id', 'in', ids)
        .orderBy('reported_at')
        .orderBy('id')
        .execute(),
      db
        .selectFrom('nickname_reports')
        .selectAll()
        .where('issue_id', 'in', ids)
        .orderBy('reported_at')
        .orderBy('id')
        .execute(),
      db
        .selectFrom('illegal_content_notices')
        .selectAll()
        .where('issue_id', 'in', ids)
        .orderBy('sent_at')
        .orderBy('id')
        .execute(),
      db
        .selectFrom('filter_flags')
        .selectAll()
        .where('issue_id', 'in', ids)
        .orderBy('flagged_at')
        .orderBy('id')
        .execute(),
    ]);
    return rows.map((row) =>
      Issue.fromSnapshot({
        id: row.id,
        content: contentOf(row),
        number: row.number,
        openedAt: row.opened_at,
        hidden: row.hidden,
        decision:
          row.outcome === null
            ? null
            : {
                outcome: row.outcome,
                facts: row.facts!,
                translatedFacts: row.translated_facts!,
                rule: row.rule!,
                decidedAt: row.decided_at!,
              },
        blockedCreator: row.blocked_creator,
        dilemmaReports: dilemmaReports
          .filter(({ issue_id }) => issue_id === row.id)
          .map((report) => ({
            id: report.id,
            dilemmaId: report.dilemma_id,
            version: report.version,
            reason: report.reason,
            comment: report.comment,
            language: report.language,
            identity: report.identity,
            reportedAt: report.reported_at,
          })),
        nicknameReports: nicknameReports
          .filter(({ issue_id }) => issue_id === row.id)
          .map((report) => ({
            id: report.id,
            nickname: report.nickname,
            owner: report.owner,
            reason: report.reason,
            comment: report.comment,
            identity: report.identity,
            reportedAt: report.reported_at,
          })),
        notices: notices
          .filter(({ issue_id }) => issue_id === row.id)
          .map((notice) => ({
            id: notice.id,
            reference: notice.reference,
            explanation: notice.explanation,
            name: notice.name,
            email: notice.email,
            language: notice.language,
            identity: notice.identity,
            sentAt: notice.sent_at,
          })),
        filterFlags: filterFlags
          .filter(({ issue_id }) => issue_id === row.id)
          .map((flag) => ({
            id: flag.id,
            dilemmaId: flag.dilemma_id,
            version: flag.version,
            purpose: flag.purpose,
            reasons: flag.reasons,
            language: flag.language,
            identity: flag.identity,
            flaggedAt: flag.flagged_at,
          })),
      }),
    );
  }

  async #save(db: Transaction<ModerationTables>, snapshot: IssueSnapshot): Promise<void> {
    const { id, content, decision } = snapshot;
    const changing = {
      number: snapshot.number,
      hidden: snapshot.hidden,
      outcome: decision?.outcome ?? null,
      facts: decision?.facts ?? null,
      translated_facts: decision ? JSON.stringify(decision.translatedFacts) : null,
      rule: decision?.rule ?? null,
      decided_at: decision?.decidedAt ?? null,
      blocked_creator: snapshot.blockedCreator,
    };
    await db
      .insertInto('moderation_issues')
      .values({
        id,
        content_kind: content.kind,
        dilemma_id: content.kind === 'dilemma' ? content.dilemmaId : null,
        nickname: content.kind === 'nickname' ? content.nickname : null,
        nickname_owner: content.kind === 'nickname' ? content.owner : null,
        reference: content.kind === 'reference' ? content.reference : null,
        reviewed_dilemma_id: content.kind === 'dilemma-review' ? content.dilemmaId : null,
        reviewed_version: content.kind === 'dilemma-review' ? content.version : null,
        opened_at: snapshot.openedAt,
        ...changing,
      })
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet({
          number: sql`coalesce(moderation_issues.number, excluded.number)`,
          hidden: sql`moderation_issues.hidden or excluded.hidden`,
          outcome: sql`coalesce(moderation_issues.outcome, excluded.outcome)`,
          facts: sql`coalesce(moderation_issues.facts, excluded.facts)`,
          translated_facts: sql`coalesce(moderation_issues.translated_facts, excluded.translated_facts)`,
          rule: sql`coalesce(moderation_issues.rule, excluded.rule)`,
          decided_at: sql`coalesce(moderation_issues.decided_at, excluded.decided_at)`,
          // Only the job that reads the decisions sets it, and unlinking or unblocking empties it.
          blocked_creator: sql`excluded.blocked_creator`,
          // Unlinking only ever empties it.
          nickname_owner: sql`case when excluded.nickname_owner is null then null else moderation_issues.nickname_owner end`,
        }),
      )
      .execute();
    // Reports, notices and filter flags never change but to lose who made them, once their data
    // are deleted: the new ones are added, and the rest only ever lose it.
    if (snapshot.dilemmaReports.length > 0) {
      await db
        .insertInto('dilemma_reports')
        .values(
          snapshot.dilemmaReports.map((report) => ({
            id: report.id,
            issue_id: id,
            dilemma_id: report.dilemmaId,
            version: report.version,
            reason: report.reason,
            comment: report.comment,
            language: report.language,
            identity: report.identity,
            reported_at: report.reportedAt,
          })),
        )
        .onConflict((conflict) =>
          conflict.column('id').doUpdateSet({ identity: relinked('dilemma_reports', 'identity') }),
        )
        .execute();
    }
    if (snapshot.nicknameReports.length > 0) {
      await db
        .insertInto('nickname_reports')
        .values(
          snapshot.nicknameReports.map((report) => ({
            id: report.id,
            issue_id: id,
            nickname: report.nickname,
            owner: report.owner,
            reason: report.reason,
            comment: report.comment,
            identity: report.identity,
            reported_at: report.reportedAt,
          })),
        )
        .onConflict((conflict) =>
          conflict.column('id').doUpdateSet({
            identity: relinked('nickname_reports', 'identity'),
            owner: unlinked('nickname_reports', 'owner'),
          }),
        )
        .execute();
    }
    if (snapshot.notices.length > 0) {
      await db
        .insertInto('illegal_content_notices')
        .values(
          snapshot.notices.map((notice) => ({
            id: notice.id,
            issue_id: id,
            reference: notice.reference,
            explanation: notice.explanation,
            name: notice.name,
            email: notice.email,
            language: notice.language,
            identity: notice.identity,
            sent_at: notice.sentAt,
          })),
        )
        .onConflict((conflict) =>
          conflict.column('id').doUpdateSet({
            identity: unlinked('illegal_content_notices', 'identity'),
            name: unlinked('illegal_content_notices', 'name'),
            email: unlinked('illegal_content_notices', 'email'),
          }),
        )
        .execute();
    }
    if (snapshot.filterFlags.length > 0) {
      await db
        .insertInto('filter_flags')
        .values(
          snapshot.filterFlags.map((flag) => ({
            id: flag.id,
            issue_id: id,
            dilemma_id: flag.dilemmaId,
            version: flag.version,
            purpose: flag.purpose,
            reasons: JSON.stringify(flag.reasons),
            language: flag.language,
            identity: flag.identity,
            flagged_at: flag.flaggedAt,
          })),
        )
        .onConflict((conflict) =>
          conflict.column('id').doUpdateSet({ identity: relinked('filter_flags', 'identity') }),
        )
        .execute();
    }
  }
}

/**
 * The identity of who sent an entry, which a save may pass to the account a device signs in to, or
 * empty, but never fill again once emptied: what unlinking someone takes away.
 */
function relinked(table: string, column: string) {
  return sql<
    string | null
  >`case when ${sql.ref(`${table}.${column}`)} is null then null else ${sql.ref(`excluded.${column}`)} end`;
}

/** A column that a save may empty, never fill again: what unlinking someone takes away. */
function unlinked(table: string, column: string) {
  return sql<null>`case when ${sql.ref(`excluded.${column}`)} is null then null else ${sql.ref(`${table}.${column}`)} end`;
}
