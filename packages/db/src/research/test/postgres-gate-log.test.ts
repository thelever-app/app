import { expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresGateLog } from '../postgres-gate-log.ts';

const database = useTestDatabase<Database>();

it('should keep what the consent gate decided, and never who', async () => {
  // Arrange
  const log = new PostgresGateLog(database.db());

  // Act
  await log.record([
    { on: '2026-12-31', from: 'room', outcome: 'entered', consentVersion: 1, events: 12 },
    { on: '2026-12-31', from: 'alone', outcome: 'left-out', reason: 'no-consent', events: 1 },
  ]);
  await log.record([]);

  // Assert
  const rows = await database
    .db()
    .selectFrom('research.gate_decisions')
    .select(['played_in', 'outcome', 'consent_version', 'reason', 'events'])
    .orderBy('id')
    .execute();
  expect(rows).toEqual([
    { played_in: 'room', outcome: 'entered', consent_version: 1, reason: null, events: 12 },
    {
      played_in: 'alone',
      outcome: 'left-out',
      consent_version: null,
      reason: 'no-consent',
      events: 1,
    },
  ]);
});
