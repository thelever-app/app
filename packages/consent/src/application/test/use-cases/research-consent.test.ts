import { describe, expect, it } from 'vitest';
import { InMemoryAnalyticsObjectionRepository } from '../../../adapters/in-memory/in-memory-analytics-objection-repository.ts';
import { InMemoryConsentCounters } from '../../../adapters/in-memory/in-memory-consent-counters.ts';
import { InMemoryResearchConsentRepository } from '../../../adapters/in-memory/in-memory-research-consent-repository.ts';
import { LicenceNeedsResearchError } from '../../../domain/errors/licence-needs-research.error.ts';
import { NotCurrentVersionError } from '../../../domain/errors/not-current-version.error.ts';
import { UnderEighteenError } from '../../../domain/errors/under-eighteen.error.ts';
import type { DatasetConsentVersions } from '../../../domain/vos/dataset-consent.vo.ts';
import {
  type AnswerResearchQuestionInput,
  AnswerResearchQuestionUseCase,
} from '../../use-cases/answer-research-question.use-case.ts';
import { GetResearchConsentUseCase } from '../../use-cases/get-research-consent.use-case.ts';
import { ShowResearchReminderUseCase } from '../../use-cases/show-research-reminder.use-case.ts';
import { WithdrawDatasetConsentAgainUseCase } from '../../use-cases/withdraw-dataset-consent-again.use-case.ts';

const NOW = new Date('2026-12-30T10:00:00Z');
const CURRENT: DatasetConsentVersions = { research: 2, 'commercial-licence': 1 };

function setUp({ underEighteen = false }: { underEighteen?: boolean } = {}) {
  const repository = new InMemoryResearchConsentRepository();
  const objections = new InMemoryAnalyticsObjectionRepository();
  const counters = new InMemoryConsentCounters();
  const clock = { now: () => NOW };
  const withdrawalsLogged: string[] = [];
  let issued = 0;
  const researchIds = { next: () => `research-id-${++issued}` };
  const ages = { isUnderEighteen: async () => underEighteen };
  return {
    repository,
    objections,
    counters,
    withdrawalsLogged,
    withdrawAgain: new WithdrawDatasetConsentAgainUseCase(repository),
    answer: new AnswerResearchQuestionUseCase(
      repository,
      CURRENT,
      researchIds,
      ages,
      objections,
      counters,
      clock,
      {
        gameConsentWithdrawn: async () => undefined,
        datasetConsentWithdrawn: async (identity, consent) =>
          void withdrawalsLogged.push(`${identity} ${consent}`),
      },
    ),
    getResearchConsent: new GetResearchConsentUseCase(repository, CURRENT),
    showReminder: new ShowResearchReminderUseCase(repository, clock),
  };
}

const BOTH = ['research', 'commercial-licence'] as const;

function answerOf(
  overrides: Partial<AnswerResearchQuestionInput> = {},
): AnswerResearchQuestionInput {
  return {
    identity: 'uid-ana',
    research: false,
    commercialLicence: false,
    shownAsGiven: [],
    shown: CURRENT,
    moment: 'first-access',
    language: 'es',
    globalPrivacyControl: false,
    ...overrides,
  };
}

describe('GetResearchConsentUseCase', () => {
  it('should tell who was never asked that nothing is given and the reminder is still to show', async () => {
    // Arrange
    const { getResearchConsent } = setUp();

    // Act & Assert
    expect(await getResearchConsent.execute('uid-ana')).toEqual({
      researchVersion: undefined,
      commercialLicenceVersion: undefined,
      answered: false,
      reminderDue: true,
      current: CURRENT,
    });
  });
});

describe('AnswerResearchQuestionUseCase', () => {
  it('should keep the research consent given, alone, and count it', async () => {
    // Arrange
    const { answer, repository, counters } = setUp();

    // Act
    const view = await answer.execute(answerOf({ research: true }));

    // Assert
    expect(view).toEqual({
      researchVersion: 2,
      commercialLicenceVersion: undefined,
      answered: true,
      reminderDue: false,
      current: CURRENT,
    });
    expect((await repository.findByIdentity('uid-ana')).researchId).toBe('research-id-1');
    expect(counters.counted).toEqual([
      { consent: 'research', outcome: 'given', moment: 'first-access', language: 'es' },
      {
        consent: 'commercial-licence',
        outcome: 'not-given',
        moment: 'first-access',
        language: 'es',
      },
    ]);
  });

  it('should keep that the question was answered when nothing is given', async () => {
    // Arrange
    const { answer, repository, counters } = setUp();

    // Act
    const view = await answer.execute(answerOf());

    // Assert
    expect(view.answered).toBe(true);
    expect(view.researchVersion).toBeUndefined();
    expect((await repository.findByIdentity('uid-ana')).toSnapshot()).toMatchObject({
      research: null,
      commercialLicence: null,
      answeredAt: NOW,
    });
    expect(counters.counted).toEqual([
      { consent: 'research', outcome: 'not-given', moment: 'first-access', language: 'es' },
    ]);
  });

  it('should keep each consent on its own when both are given', async () => {
    // Arrange
    const { answer, counters } = setUp();

    // Act
    const view = await answer.execute(answerOf({ research: true, commercialLicence: true }));

    // Assert
    expect(view.researchVersion).toBe(2);
    expect(view.commercialLicenceVersion).toBe(1);
    expect(counters.counted).toEqual([
      { consent: 'research', outcome: 'given', moment: 'first-access', language: 'es' },
      { consent: 'commercial-licence', outcome: 'given', moment: 'first-access', language: 'es' },
    ]);
  });

  it('should not take the commercial licence consent without the research consent', async () => {
    // Arrange
    const { answer, repository, counters } = setUp();

    // Act & Assert
    await expect(answer.execute(answerOf({ commercialLicence: true }))).rejects.toThrow(
      LicenceNeedsResearchError,
    );
    expect((await repository.findByIdentity('uid-ana')).isAnswered).toBe(false);
    expect(counters.counted).toEqual([]);
  });

  it('should take nothing from who is under 18', async () => {
    // Arrange
    const { answer, repository, counters } = setUp({ underEighteen: true });

    // Act & Assert
    await expect(answer.execute(answerOf({ research: true }))).rejects.toThrow(UnderEighteenError);
    expect((await repository.findByIdentity('uid-ana')).versionOf('research')).toBeUndefined();
    expect(counters.counted).toEqual([]);
  });

  it('should not take a version of the text that is not the current one', async () => {
    // Arrange
    const { answer } = setUp();

    // Act & Assert
    await expect(
      answer.execute(answerOf({ research: true, shown: { research: 1, 'commercial-licence': 1 } })),
    ).rejects.toThrow(NotCurrentVersionError);
  });

  it('should leave out the commercial licence consent of a browser that sends Global Privacy Control', async () => {
    // Arrange
    const { answer, counters } = setUp();

    // Act
    const view = await answer.execute(
      answerOf({ research: true, commercialLicence: true, globalPrivacyControl: true }),
    );

    // Assert
    expect(view.researchVersion).toBe(2);
    expect(view.commercialLicenceVersion).toBeUndefined();
    expect(counters.counted).toEqual([
      { consent: 'research', outcome: 'given', moment: 'first-access', language: 'es' },
    ]);
  });

  it('should withdraw the commercial licence consent with the research consent', async () => {
    // Arrange
    const { answer, repository, counters } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));
    counters.counted.length = 0;

    // Act
    const view = await answer.execute(answerOf({ moment: 'settings', shownAsGiven: BOTH }));

    // Assert
    expect(view.researchVersion).toBeUndefined();
    expect(view.commercialLicenceVersion).toBeUndefined();
    expect((await repository.findByIdentity('uid-ana')).toSnapshot().retiredResearchIds).toEqual([
      { researchId: 'research-id-1', retiredAt: NOW },
    ]);
    expect(counters.counted).toEqual([
      { consent: 'research', outcome: 'withdrawn', moment: 'settings', language: 'es' },
      { consent: 'commercial-licence', outcome: 'withdrawn', moment: 'settings', language: 'es' },
    ]);
  });

  it('should withdraw the commercial licence consent alone and leave the research consent', async () => {
    // Arrange
    const { answer, counters } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));
    counters.counted.length = 0;

    // Act
    const view = await answer.execute(
      answerOf({ research: true, moment: 'settings', shownAsGiven: BOTH }),
    );

    // Assert
    expect(view.researchVersion).toBe(2);
    expect(view.commercialLicenceVersion).toBeUndefined();
    expect(counters.counted).toEqual([
      { consent: 'commercial-licence', outcome: 'withdrawn', moment: 'settings', language: 'es' },
    ]);
  });

  it.each(['first-access', 'app-open', 'reminder'] as const)(
    'should withdraw nothing when it is answered from %s, where the boxes do not show what stands',
    async (moment) => {
      // Arrange
      const { answer, withdrawalsLogged } = setUp();
      await answer.execute(answerOf({ research: true, commercialLicence: true }));

      // Act
      const view = await answer.execute(answerOf({ moment }));

      // Assert
      expect(view.researchVersion).toBe(2);
      expect(view.commercialLicenceVersion).toBe(1);
      expect(withdrawalsLogged).toEqual([]);
    },
  );

  it('should keep a commercial licence consent given before from a browser that sends Global Privacy Control, until it is withdrawn', async () => {
    // Arrange
    const { answer } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));
    const inTheSettings = {
      moment: 'settings',
      shownAsGiven: BOTH,
      globalPrivacyControl: true,
    } as const;

    // Act
    const left = await answer.execute(
      answerOf({ ...inTheSettings, research: true, commercialLicence: true }),
    );
    const withdrawn = await answer.execute(answerOf({ ...inTheSettings, research: true }));

    // Assert
    expect(left.commercialLicenceVersion).toBe(1);
    expect(withdrawn.commercialLicenceVersion).toBeUndefined();
  });

  it('should keep each withdrawal in the deletion log', async () => {
    // Arrange
    const { answer, withdrawalsLogged } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));

    // Act
    await answer.execute(answerOf({ research: true, moment: 'settings', shownAsGiven: BOTH }));
    await answer.execute(answerOf({ moment: 'settings', shownAsGiven: ['research'] }));
    await answer.execute(answerOf({ moment: 'settings' }));

    // Assert
    expect(withdrawalsLogged).toEqual(['uid-ana commercial-licence', 'uid-ana research']);
  });

  it('should leave what was given on another device while the settings showed it as not given', async () => {
    // Arrange
    const { answer, withdrawalsLogged } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));

    // Act
    const view = await answer.execute(answerOf({ moment: 'settings', shownAsGiven: [] }));

    // Assert
    expect(view.researchVersion).toBe(2);
    expect(view.commercialLicenceVersion).toBe(1);
    expect(withdrawalsLogged).toEqual([]);
  });

  it('should not bring back what was withdrawn on another device while the settings showed it as given', async () => {
    // Arrange
    const { answer, counters } = setUp();
    await answer.execute(answerOf({ research: true }));
    await answer.execute(answerOf({ moment: 'settings', shownAsGiven: ['research'] }));
    counters.counted.length = 0;

    // Act: the licence ticked on the screen that still showed the research consent.
    const view = await answer.execute(
      answerOf({
        research: true,
        commercialLicence: true,
        moment: 'settings',
        shownAsGiven: ['research'],
      }),
    );

    // Assert
    expect(view.researchVersion).toBeUndefined();
    expect(view.commercialLicenceVersion).toBeUndefined();
    expect(counters.counted).toEqual([]);
  });

  it('should count nothing in the settings when nothing changes', async () => {
    // Arrange
    const { answer, counters } = setUp();
    await answer.execute(answerOf({ research: true }));
    counters.counted.length = 0;

    // Act
    await answer.execute(
      answerOf({ research: true, moment: 'settings', shownAsGiven: ['research'] }),
    );

    // Assert
    expect(counters.counted).toEqual([]);
  });

  it('should start with another research id when the research consent is given again', async () => {
    // Arrange
    const { answer, repository } = setUp();
    await answer.execute(answerOf({ research: true }));
    await answer.execute(answerOf({ moment: 'settings', shownAsGiven: ['research'] }));

    // Act
    await answer.execute(answerOf({ research: true, moment: 'settings' }));

    // Assert
    expect((await repository.findByIdentity('uid-ana')).researchId).toBe('research-id-2');
  });

  it('should count nothing of who objects to product analytics', async () => {
    // Arrange
    const { answer, objections, counters } = setUp();
    await objections.object('uid-ana', NOW);

    // Act
    const view = await answer.execute(answerOf({ research: true }));

    // Assert
    expect(view.researchVersion).toBe(2);
    expect(counters.counted).toEqual([]);
  });
});

describe('WithdrawDatasetConsentAgainUseCase', () => {
  const LATER = new Date(NOW.getTime() + 60_000);
  const BEFORE = new Date(NOW.getTime() - 60_000);

  it('should withdraw again, as of then, the research consent a backup brought back', async () => {
    // Arrange
    const { answer, withdrawAgain, repository } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));

    // Act
    await withdrawAgain.execute({ identity: 'uid-ana', consent: 'research', withdrawnAt: LATER });

    // Assert
    expect((await repository.findByIdentity('uid-ana')).toSnapshot()).toMatchObject({
      research: { withdrawnAt: LATER },
      commercialLicence: { withdrawnAt: LATER },
      researchId: null,
      retiredResearchIds: [{ researchId: 'research-id-1', retiredAt: LATER }],
    });
  });

  it('should withdraw again the commercial licence consent alone', async () => {
    // Arrange
    const { answer, withdrawAgain, repository } = setUp();
    await answer.execute(answerOf({ research: true, commercialLicence: true }));

    // Act
    await withdrawAgain.execute({
      identity: 'uid-ana',
      consent: 'commercial-licence',
      withdrawnAt: LATER,
    });

    // Assert
    expect((await repository.findByIdentity('uid-ana')).toSnapshot()).toMatchObject({
      research: { withdrawnAt: null },
      commercialLicence: { withdrawnAt: LATER },
    });
  });

  it('should leave a consent given after that withdrawal', async () => {
    // Arrange
    const { answer, withdrawAgain, repository } = setUp();
    await answer.execute(answerOf({ research: true }));

    // Act
    await withdrawAgain.execute({ identity: 'uid-ana', consent: 'research', withdrawnAt: BEFORE });

    // Assert
    expect((await repository.findByIdentity('uid-ana')).versionOf('research')).toBe(2);
  });
});

describe('ShowResearchReminderUseCase', () => {
  it('should keep that the reminder was shown, so there is no second one', async () => {
    // Arrange
    const { showReminder, getResearchConsent } = setUp();

    // Act
    await showReminder.execute('uid-ana');

    // Assert
    expect((await getResearchConsent.execute('uid-ana')).reminderDue).toBe(false);
  });

  it('should not count as an answer to the question', async () => {
    // Arrange
    const { showReminder, getResearchConsent } = setUp();

    // Act
    await showReminder.execute('uid-ana');

    // Assert
    expect((await getResearchConsent.execute('uid-ana')).answered).toBe(false);
  });
});
