import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaCatalog } from '../../../adapters/in-memory/in-memory-dilemma-catalog.ts';
import { InMemoryDilemmaReports } from '../../../adapters/in-memory/in-memory-dilemma-reports.ts';
import { ManualClock } from '../../../adapters/in-memory/manual-clock.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { InvalidReportLanguageError } from '../../errors/invalid-report-language.error.ts';
import { InvalidReportReasonError } from '../../errors/invalid-report-reason.error.ts';
import { ReportFromCatalogUseCase } from '../../use-cases/report-from-catalog.use-case.ts';

const OPTIONS = [
  { optionId: 'TestOptionA', text: 'Sí' },
  { optionId: 'TestOptionB', text: 'No' },
];
const AT = new Date('2026-12-18T10:00:00Z');

function setUp() {
  const catalog = new InMemoryDilemmaCatalog([
    { dilemmaId: 'TestDilemmaInCatalog', text: '¿Lo harías?', options: OPTIONS },
    {
      dilemmaId: 'TestDilemmaInExploration',
      text: '¿Lo dirías?',
      options: OPTIONS,
      status: 'in-exploration',
    },
    {
      dilemmaId: 'TestDilemmaOfAna',
      text: '¿Lo contarías?',
      options: OPTIONS,
      creator: 'TestAnaIdentity',
    },
    {
      dilemmaId: 'TestPrivateDilemma',
      text: '¿Lo callarías?',
      options: OPTIONS,
      status: 'private',
      creator: 'TestLuisIdentity',
    },
  ]);
  const reports = new InMemoryDilemmaReports();
  return {
    reports,
    reportFromCatalog: new ReportFromCatalogUseCase(catalog, reports, new ManualClock(AT)),
  };
}

describe('ReportFromCatalogUseCase', () => {
  it('should hand Moderation the report of a dilemma of the catalog, at its current version', async () => {
    // Arrange
    const { reports, reportFromCatalog } = setUp();

    // Act
    await reportFromCatalog.execute({
      identity: 'TestAnaIdentity',
      dilemmaId: 'TestDilemmaInCatalog',
      reason: 'confusing',
      comment: '  TestComment  ',
      language: 'es',
    });

    // Assert
    expect(reports.reports).toEqual([
      {
        dilemmaId: 'TestDilemmaInCatalog',
        version: 1,
        reason: 'confusing',
        comment: 'TestComment',
        language: 'es',
        identity: 'TestAnaIdentity',
        at: AT,
      },
    ]);
  });

  it.each([
    ['one in exploration, which is not in the catalog yet', 'TestDilemmaInExploration'],
    ['a private one', 'TestPrivateDilemma'],
    ['one of the player', 'TestDilemmaOfAna'],
    ['one that does not exist', 'TestUnknownDilemma'],
  ])('should not report %s', async (_case, dilemmaId) => {
    // Arrange
    const { reports, reportFromCatalog } = setUp();

    // Act & Assert
    await expect(
      reportFromCatalog.execute({
        identity: 'TestAnaIdentity',
        dilemmaId,
        reason: 'offensive',
        language: 'es',
      }),
    ).rejects.toThrow(DilemmaNotFoundError);
    expect(reports.reports).toEqual([]);
  });

  it('should reject a reason it does not know', async () => {
    // Arrange
    const { reportFromCatalog } = setUp();

    // Act & Assert
    await expect(
      reportFromCatalog.execute({
        identity: 'TestAnaIdentity',
        dilemmaId: 'TestDilemmaInCatalog',
        reason: 'boring',
        language: 'es',
      }),
    ).rejects.toThrow(InvalidReportReasonError);
  });

  it('should reject a language the dilemmas are not read in', async () => {
    // Arrange
    const { reportFromCatalog } = setUp();

    // Act & Assert
    await expect(
      reportFromCatalog.execute({
        identity: 'TestAnaIdentity',
        dilemmaId: 'TestDilemmaInCatalog',
        reason: 'offensive',
        language: 'xx',
      }),
    ).rejects.toThrow(InvalidReportLanguageError);
  });
});
