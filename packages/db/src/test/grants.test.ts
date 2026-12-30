import { type DilemmaVotedAlone, SCHEMA_VERSION } from '@thelever-app/events';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import {
  grantDatasetAccess,
  grantDilemmaAccess,
  grantDilemmaReadAccess,
  grantRowAccess,
} from '../grants.ts';
import { PostgresResearchRecords } from '../research/postgres-research-records.ts';
import type { Database } from '../schema.ts';
import { currentTransaction, inTransaction } from '../transaction.ts';
import { useTestDatabase } from './support/test-database.ts';

/** A role of the whole server, as the IAM user of the room server is in Cloud SQL. */
const APP_USER = 'thelever_test_app_user';
/** A role of the whole server, as the IAM user of the job that loads the catalog is in Cloud SQL. */
const CATALOG_USER = 'thelever_test_catalog_user';
/** A role of the whole server, as the IAM user of the public web is in Cloud SQL. */
const SITE_USER = 'thelever_test_site_user';

/** A role of the whole server, as the IAM users that touch the dataset are in Cloud SQL. */
const DATASET_USER = 'thelever_test_dataset_user';

const VOTED_ALONE: DilemmaVotedAlone = {
  kind: 'dilemma-voted-alone',
  schemaVersion: SCHEMA_VERSION,
  date: '2026-12-31',
  partOfDay: 'morning',
  researchId: '00000000-0000-4000-8000-00000000000a',
  consent: { whenPlaying: 1, onEntering: 1 },
  dilemma: { id: 'TestDilemma', version: 1 },
  option: 0,
  language: 'es',
  votedFrom: 'link',
  worldPrediction: null,
};

const database = useTestDatabase<Database>();

async function privilegeOf(
  table: string,
  privilege: string,
  user = APP_USER,
): Promise<boolean | undefined> {
  const { rows } = await sql<{
    granted: boolean;
  }>`select has_table_privilege(${user}, ${table}, ${privilege}) as granted`.execute(database.db());
  return rows[0]?.granted;
}

describe('grantRowAccess', () => {
  it('should let the user read and write the rows of the tables of the app, and nothing else', async () => {
    // Arrange
    await sql`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'thelever_test_app_user') then
          create role thelever_test_app_user;
        end if;
        if not exists (select from pg_roles where rolname = 'thelever_test_extension_owner') then
          create role thelever_test_extension_owner;
        end if;
      end $$
    `.execute(database.db());
    // A view of another owner, as those of an extension are.
    await sql`create view test_view_of_another_owner as select 1 as one`.execute(database.db());
    await sql`alter view test_view_of_another_owner owner to thelever_test_extension_owner`.execute(
      database.db(),
    );

    // Act
    await grantRowAccess(database.db(), APP_USER);

    // Assert
    for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
      expect(await privilegeOf('rooms', privilege)).toBe(true);
      expect(await privilegeOf('dilemma_versions', privilege)).toBe(true);
    }
    expect(await privilegeOf('dilemma_likes_and_answers', 'SELECT')).toBe(true);
    expect(await privilegeOf('dilemma_likes_and_answers', 'UPDATE')).toBe(false);
    expect(await privilegeOf('test_view_of_another_owner', 'SELECT')).toBe(false);
    expect(await privilegeOf('rooms', 'TRUNCATE')).toBe(false);
    expect(await privilegeOf('kysely_migration', 'SELECT')).toBe(false);
    const { rows } = await sql<{
      create: boolean;
    }>`select has_schema_privilege(${APP_USER}, 'public', 'CREATE') as create`.execute(
      database.db(),
    );
    expect(rows[0]?.create).toBe(false);
  });
});

describe('grantDilemmaAccess', () => {
  it('should let the user read and write the rows of the tables of Dilemmas, and of nothing else', async () => {
    // Arrange
    await sql`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'thelever_test_catalog_user') then
          create role thelever_test_catalog_user;
        end if;
      end $$
    `.execute(database.db());

    // Act
    await grantDilemmaAccess(database.db(), CATALOG_USER);

    // Assert
    for (const table of [
      'dilemmas',
      'dilemma_versions',
      'dilemma_version_option_arguments',
      'dilemma_pending_versions',
      'dilemma_version_rejections',
    ]) {
      for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
        expect(await privilegeOf(table, privilege, CATALOG_USER)).toBe(true);
      }
    }
    expect(await privilegeOf('rooms', 'SELECT', CATALOG_USER)).toBe(false);
    expect(await privilegeOf('game_dilemmas', 'SELECT', CATALOG_USER)).toBe(false);
    expect(await privilegeOf('room_rounds', 'SELECT', CATALOG_USER)).toBe(false);
    expect(await privilegeOf('dilemma_likes', 'SELECT', CATALOG_USER)).toBe(false);
    expect(await privilegeOf('dilemma_likes_and_answers', 'SELECT', CATALOG_USER)).toBe(false);
    expect(await privilegeOf('dilemma_reports', 'SELECT', CATALOG_USER)).toBe(false);
  });

  it('should take away from the user what it had of the tables of the other contexts', async () => {
    // Arrange: what the catalog job got when every table named dilemma_ was granted to it.
    await sql`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'thelever_test_catalog_user') then
          create role thelever_test_catalog_user;
        end if;
      end $$
    `.execute(database.db());
    await sql`grant select, insert, update, delete on table dilemma_likes to ${sql.id(CATALOG_USER)}`.execute(
      database.db(),
    );

    // Act
    await grantDilemmaAccess(database.db(), CATALOG_USER);

    // Assert
    for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
      expect(await privilegeOf('dilemma_likes', privilege, CATALOG_USER)).toBe(false);
    }
    expect(await privilegeOf('dilemmas', 'INSERT', CATALOG_USER)).toBe(true);
  });
});

describe('grantDilemmaReadAccess', () => {
  it('should let the user only read the rows of the tables of Dilemmas', async () => {
    // Arrange
    await sql`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'thelever_test_site_user') then
          create role thelever_test_site_user;
        end if;
      end $$
    `.execute(database.db());

    // Act
    await grantDilemmaReadAccess(database.db(), SITE_USER);

    // Assert
    for (const table of ['dilemmas', 'dilemma_versions', 'dilemma_version_option_arguments']) {
      expect(await privilegeOf(table, 'SELECT', SITE_USER)).toBe(true);
      for (const privilege of ['INSERT', 'UPDATE', 'DELETE']) {
        expect(await privilegeOf(table, privilege, SITE_USER)).toBe(false);
      }
    }
    expect(await privilegeOf('rooms', 'SELECT', SITE_USER)).toBe(false);
  });
});

describe('grantDatasetAccess', () => {
  const PRIVILEGES = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE'];

  it.each([
    ['keeps', ['SELECT', 'INSERT', 'UPDATE', 'DELETE']],
    ['adds', ['INSERT']],
    ['reads', ['SELECT']],
  ] as const)('should let who %s the dataset do only that in it', async (what, granted) => {
    // Arrange
    await sql`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'thelever_test_dataset_user') then
          create role thelever_test_dataset_user;
        end if;
      end $$
    `.execute(database.db());

    // Act
    await grantDatasetAccess(database.db(), DATASET_USER, what);

    // Assert
    for (const table of ['research.records', 'research.gate_decisions']) {
      for (const privilege of PRIVILEGES) {
        expect(await privilegeOf(table, privilege, DATASET_USER), `${privilege} ${table}`).toBe(
          (granted as readonly string[]).includes(privilege),
        );
      }
    }
    expect(await privilegeOf('rooms', 'SELECT', DATASET_USER)).toBe(false);
  });

  it('should leave the dataset out of what the rows of the app give', async () => {
    await grantRowAccess(database.db(), APP_USER);

    expect(await privilegeOf('research.records', 'SELECT')).toBe(false);
    expect(await privilegeOf('research.records', 'INSERT')).toBe(false);
  });

  it('should let who only adds records add them, without reading them back', async () => {
    await grantDatasetAccess(database.db(), DATASET_USER, 'adds');

    const added = inTransaction(database.db(), async () => {
      await sql`set local role thelever_test_dataset_user`.execute(currentTransaction()!);
      await new PostgresResearchRecords(database.db()).add([
        { enteredOn: '2026-12-31', event: VOTED_ALONE },
      ]);
    });

    await expect(added).resolves.toBeUndefined();
  });
});
