import { randomUUID } from 'node:crypto';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0059-rounds-specific-and-new';
const THIS = '0060-private-dilemmas';
const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** An empty database of its own, migrated up to `migration`. */
async function databaseAt(migration: string): Promise<Kysely<Database>> {
  const name = `thelever_test_${randomUUID().replaceAll('-', '')}`;
  await onServer((quote) => `CREATE DATABASE ${quote(name)}`);
  const { db, close } = await openDatabase<Database>(
    { kind: 'url', url: urlOf(name) },
    { maxConnections: 2, logger: new ConsoleLogger() },
  );
  cleanups.push(async () => {
    await close();
    await onServer((quote) => `DROP DATABASE IF EXISTS ${quote(name)} WITH (FORCE)`);
  });
  await migrateTo(db, migration);
  return db;
}

/** Test data: a private dilemma of a player at its first version. */
async function privateDilemma(db: Kysely<Database>, id: string): Promise<void> {
  await sql`
    insert into dilemmas (id, public_id, language, creator_type, creator_identity, visibility)
    values (${id}, ${`${id}Public`}, 'es', 'player', 'TestCreator', 'private')
  `.execute(db);
  await sql`
    insert into dilemma_versions (dilemma_id, number, text, category, minimum_age, type,
      compromising, scale, fixed_order, has_gap, status)
    values (${id}, 1, 'TestText', 'honesty', 16, 'standard', false, 'everyday', false, false,
      'rejected')
  `.execute(db);
}

/** Test data: an issue of that kind with those columns of its content. */
async function issueOf(
  db: Kysely<Database>,
  id: string,
  kind: string,
  content: { readonly dilemmaId?: string; readonly reviewed?: readonly [string, number] },
): Promise<void> {
  await sql`
    insert into moderation_issues (id, content_kind, dilemma_id, reviewed_dilemma_id,
      reviewed_version, opened_at)
    values (${id}, ${kind}, ${content.dilemmaId ?? null}, ${content.reviewed?.[0] ?? null},
      ${content.reviewed?.[1] ?? null}, now())
  `.execute(db);
}

describe(`Migration ${THIS}`, () => {
  it('should keep the issues opened before, and take an issue of a version without a foreign key', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    await privateDilemma(db, 'TestReported');
    await sql`
      insert into moderation_issues (id, content_kind, dilemma_id, opened_at)
      values ('TestDilemmaIssue', 'dilemma', 'TestReported', now())
    `.execute(db);

    // Act
    await migrateTo(db, THIS);

    // Assert
    await issueOf(db, 'TestReviewIssue', 'dilemma-review', { reviewed: ['TestGone', 3] });
    const issues = await sql<{ id: string; content_kind: string }>`
      select id, content_kind from moderation_issues order by id
    `.execute(db);
    expect(issues.rows).toEqual([
      { id: 'TestDilemmaIssue', content_kind: 'dilemma' },
      { id: 'TestReviewIssue', content_kind: 'dilemma-review' },
    ]);
  });

  it('should take each kind of issue with its own columns only, and one undecided issue per version', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await privateDilemma(db, 'TestDilemma');
    await issueOf(db, 'TestReviewIssue', 'dilemma-review', { reviewed: ['TestDilemma', 1] });

    // Act & Assert
    await expect(issueOf(db, 'TestHalfIssue', 'dilemma-review', {})).rejects.toThrow(
      /moderation_issues_dilemma_review_check/,
    );
    await expect(
      issueOf(db, 'TestMixedIssue', 'dilemma', {
        dilemmaId: 'TestDilemma',
        reviewed: ['TestDilemma', 1],
      }),
    ).rejects.toThrow(/moderation_issues_dilemma_review_check/);
    await expect(
      issueOf(db, 'TestSecondIssue', 'dilemma-review', { reviewed: ['TestDilemma', 1] }),
    ).rejects.toThrow(/moderation_issues_undecided_dilemma_review/);
    await expect(
      issueOf(db, 'TestNextIssue', 'dilemma-review', { reviewed: ['TestDilemma', 2] }),
    ).resolves.toBeUndefined();
  });

  it('should delete the changes in review and the rejections with the dilemma, and keep the plays', async () => {
    // Arrange
    const db = await databaseAt(THIS);
    await privateDilemma(db, 'TestDilemma');
    await sql`
      insert into dilemma_pending_versions (dilemma_id, version)
      values ('TestDilemma', '{"number": 2}')
    `.execute(db);
    await sql`
      insert into dilemma_version_rejections (dilemma_id, version, facts, rule, decided_at)
      values ('TestDilemma', 1, '{"es": "TestHechos"}', 'TestRule', now())
    `.execute(db);
    await sql`
      insert into private_dilemma_plays (game_id, dilemma_id, version, positions, reactions)
      values ('TestNoGame', 'TestDilemma', 1, '{0, 1}', '{}')
    `.execute(db);

    // Act
    await sql`delete from dilemma_versions where dilemma_id = 'TestDilemma'`.execute(db);
    await sql`delete from dilemmas where id = 'TestDilemma'`.execute(db);

    // Assert
    const counts = await sql<{ pending: number; rejections: number; plays: number }>`
      select
        (select count(*)::integer from dilemma_pending_versions) as pending,
        (select count(*)::integer from dilemma_version_rejections) as rejections,
        (select count(*)::integer from private_dilemma_plays) as plays
    `.execute(db);
    expect(counts.rows).toEqual([{ pending: 0, rejections: 0, plays: 1 }]);
  });
});
