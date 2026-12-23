import { describe, expect, it } from 'vitest';
import { ReceiveDoubtfulDilemmaUseCase } from '../../use-cases/receive-doubtful-dilemma.use-case.ts';
import { SendIssueEventUseCase } from '../../use-cases/send-issue-event.use-case.ts';
import { ReadDecisionUseCase } from '../../use-cases/read-decision.use-case.ts';
import { GetUndecidedIssuesUseCase } from '../../use-cases/get-undecided-issues.use-case.ts';
import { GetBlockingIssuesUseCase } from '../../use-cases/get-blocking-issues.use-case.ts';
import { ReadUnblockUseCase } from '../../use-cases/read-unblock.use-case.ts';
import { ReceiveDilemmaReportUseCase } from '../../use-cases/receive-dilemma-report.use-case.ts';
import { AT, moderationTestPorts } from '../moderation-test-ports.ts';

const REASONS = 'Hechos: TestFacts\nRegla: 4.2';

function setUp() {
  const ports = moderationTestPorts();
  ports.accounts.set('TestCreator', 'creator@example.com');
  const receive = new ReceiveDoubtfulDilemmaUseCase(ports);
  const send = new SendIssueEventUseCase(ports);
  const read = new ReadDecisionUseCase(ports);
  const undecided = new GetUndecidedIssuesUseCase(ports.issues);
  const blocking = new GetBlockingIssuesUseCase(ports.issues);
  const unblock = new ReadUnblockUseCase(ports);
  const report = new ReceiveDilemmaReportUseCase(ports);
  return {
    ...ports,
    blocking,
    report: (dilemmaId: string) =>
      report.execute({
        dilemmaId,
        version: 1,
        reason: 'offensive',
        comment: null,
        language: 'es',
        identity: 'TestReporter',
        reportedAt: AT,
      }),
    flag: (change: object = {}) =>
      receive.execute({
        dilemmaId: 'TestPrivate',
        version: 2,
        purpose: 'private',
        reasons: [{ rule: 'aimed-at-someone-in-the-group', facts: 'TestFilterFacts' }],
        language: 'fr',
        identity: 'TestCreator',
        flaggedAt: AT,
        ...change,
      }),
    sync: async () => {
      while (await send.execute()) {
        // One more.
      }
      for (const id of await undecided.execute()) await read.execute(id);
      for (const id of await blocking.execute()) await unblock.execute(id);
      while (await send.execute()) {
        // One more.
      }
    },
  };
}

describe('A private dilemma the automatic filter found doubtful', () => {
  it('should open an issue with the version and the rule, without its text nor who created it', async () => {
    // Arrange
    const { flag, sync, tracker } = setUp();
    await flag();

    // Act
    await sync();

    // Assert
    const [issue, ...others] = tracker.issues();
    expect(others).toEqual([]);
    expect(issue?.title).toBe('Dilema privado dudoso');
    expect(issue?.body).toContain('versión 2');
    expect(issue?.body).toContain('Dirigido contra alguien del grupo');
    expect(issue?.body).toContain("dilemma_id = 'TestPrivate'");
    expect(issue?.body).not.toContain('TestCreator');
    expect(issue?.body).not.toContain('TestFilterFacts');
  });

  it('should open an issue for each version', async () => {
    // Arrange
    const { flag, sync, tracker } = setUp();
    await flag();
    await flag({ version: 3 });

    // Act
    await sync();

    // Assert
    expect(tracker.issues()).toHaveLength(2);
  });

  it('should approve it, and write to its creator in the language of the dilemma', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas, mailer } = setUp();
    await flag();
    await sync();
    tracker.decide(1, { label: 'approve', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual(['approve TestPrivate 2']);
    const [email, ...others] = mailer.sent();
    expect(others).toEqual([]);
    expect(email?.to).toBe('creator@example.com');
    expect(email?.subject).toBe('Nous avons examiné ton dilemme');
    expect(email?.text).toContain('nous l’avons approuvé');
  });

  it('should reject it with the facts in every language and the rule, and write to its creator how to appeal', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas, mailer } = setUp();
    await flag();
    await sync();
    tracker.decide(1, { label: 'reject', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.rejections).toEqual([
      {
        key: 'TestPrivate 2',
        reasons: {
          facts: expect.objectContaining({ es: 'TestFacts', fr: '[fr] TestFacts' }),
          rule: '4.2',
          decidedAt: AT,
        },
      },
    ]);
    const text = mailer.sent()[0]?.text;
    expect(text).toContain('nous l’avons refusé');
    expect(text).toContain('[fr] TestFacts');
    expect(text).toContain('section 4.2');
    expect(text).toContain('privacidad@thelever.app');
  });

  it('should write to nobody when the version no longer waits, because its creator discarded it', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas, mailer } = setUp();
    await flag();
    await sync();
    dilemmas.waiting.clear();
    tracker.decide(1, { label: 'approve', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual([]);
    expect(mailer.sent()).toEqual([]);
    expect(tracker.issues()[0]?.closed).toBe(true);
  });

  it('should write to nobody when its creator has no email', async () => {
    // Arrange
    const { flag, sync, tracker, mailer } = setUp();
    await flag({ identity: 'TestDevice' });
    await sync();
    tracker.decide(1, { label: 'approve', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(mailer.sent()).toEqual([]);
  });

  it('should open the issue again when it is closed without approve nor reject', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas } = setUp();
    await flag();
    await sync();
    tracker.decide(1, { label: 'question', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(tracker.issues()[0]?.closed).toBe(false);
    expect(dilemmas.done).toEqual([]);
  });
});

describe('A dilemma of a player that a person reviews for the catalog', () => {
  it('should say in the issue why a person reviews one the filter found nothing in', async () => {
    // Arrange
    const { flag, sync, tracker } = setUp();
    await flag({ purpose: 'publication', reasons: [] });

    // Act
    await sync();

    // Assert
    const [issue] = tracker.issues();
    expect(issue?.title).toBe('Dilema de un jugador para el catálogo');
    expect(issue?.body).toContain('usa «alguien del grupo»');
    expect(issue?.body).toContain('exploración');
  });

  it('should give the team the text of changes that wait for it, too', async () => {
    // Arrange
    const { flag, sync, tracker } = setUp();
    await flag({ purpose: 'publication' });

    // Act
    await sync();

    // Assert
    expect(tracker.issues()[0]?.body).toContain(
      "from dilemma_pending_versions where dilemma_id = 'TestPrivate'",
    );
  });

  it.each([
    { label: 'approve', text: 'nous l’avons publié' },
    { label: 'reject', text: 'nous ne l’avons pas publié' },
  ])('should write to its creator about its publication on $label', async ({ label, text }) => {
    // Arrange
    const { flag, sync, tracker, mailer } = setUp();
    await flag({ purpose: 'publication' });
    await sync();
    tracker.decide(1, { label, comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(mailer.sent()).toHaveLength(1);
    expect(mailer.sent()[0]?.text).toContain(text);
  });

  it.each([
    { purpose: 'private-changes', title: 'Cambios dudosos en un dilema privado' },
    { purpose: 'public-changes', title: 'Cambios en un dilema público de un jugador' },
  ])('should tell $purpose from a dilemma nobody plays yet', async ({ purpose, title }) => {
    // Arrange
    const { flag, sync, tracker, mailer } = setUp();
    await flag({ purpose });
    await sync();
    tracker.decide(1, { label: 'reject', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(tracker.issues()[0]?.title).toBe(title);
    expect(tracker.issues()[0]?.body).toContain('se juega la versión anterior');
    expect(mailer.sent()[0]?.text).toContain(
      'les modifications que tu as enregistrées dans ton dilemme le 22 novembre 2026',
    );
    expect(mailer.sent()[0]?.text).toContain('Ton dilemme reste comme il était');
  });

  it('should write once to a creator who cancelled the publication and asked for it again', async () => {
    // Arrange
    const { flag, sync, tracker, mailer } = setUp();
    await flag({ purpose: 'publication' });
    await flag({ purpose: 'publication', flaggedAt: new Date('2026-11-23T10:00:00Z') });
    await sync();
    tracker.decide(1, { label: 'approve', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(tracker.issues()).toHaveLength(1);
    expect(mailer.sent()).toHaveLength(1);
    expect(mailer.sent()[0]?.text).toContain('23 novembre 2026');
  });

  it('should write about a translation only when the team does not publish it', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas, mailer } = setUp();
    dilemmas.waiting.add('TestPrivate-de 1');
    await flag({ purpose: 'translation' });
    await flag({ purpose: 'translation', dilemmaId: 'TestPrivate-de', version: 1 });
    await sync();
    tracker.decide(1, { label: 'approve', comment: REASONS });
    tracker.decide(2, { label: 'reject', comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual(['approve TestPrivate 2', 'reject TestPrivate-de 1']);
    expect(mailer.sent()).toHaveLength(1);
    expect(mailer.sent()[0]?.text).toContain('nous ne publions pas cette traduction');
  });
});

describe('Blocking a creator', () => {
  it('should block who created a dilemma the team rejects, with the same reasons, and tell them', async () => {
    // Arrange
    const { flag, sync, tracker, dilemmas, mailer } = setUp();
    await flag();
    await sync();
    tracker.decide(1, { label: ['reject', 'block'], comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual(['reject TestPrivate 2', 'block TestCreator']);
    expect(dilemmas.blocks[0]?.reasons).toEqual(dilemmas.rejections[0]?.reasons);
    expect(mailer.sent()[0]?.text).toContain('tu ne peux plus créer');
  });

  it('should block who created a dilemma the team withdraws', async () => {
    // Arrange
    const { report, sync, tracker, dilemmas, blocking } = setUp();
    await report('TestDilemma');
    await sync();
    tracker.decide(1, { label: ['withdraw', 'block'], comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual(['withdraw TestDilemma', 'block TestCreator']);
    expect(await blocking.execute()).toHaveLength(1);
  });

  it('should say in the issue that there was nobody to block', async () => {
    // Arrange
    const { report, sync, tracker, dilemmas, blocking } = setUp();
    await report('TestOther');
    await sync();
    tracker.decide(1, { label: ['withdraw', 'block'], comment: REASONS });

    // Act
    await sync();

    // Assert
    expect(dilemmas.done).toEqual(['withdraw TestOther']);
    expect(tracker.issues()[0]?.comments.at(-1)).toContain('no he bloqueado a nadie');
    expect(await blocking.execute()).toEqual([]);
  });

  it.each([{ label: ['block'] }, { label: ['approve', 'block'] }])(
    'should open the issue again with $label, since only a breach blocks',
    async ({ label }) => {
      // Arrange
      const { flag, sync, tracker, dilemmas } = setUp();
      await flag();
      await sync();
      tracker.decide(1, { label, comment: REASONS });

      // Act
      await sync();

      // Assert
      const [issue] = tracker.issues();
      expect(issue?.closed).toBe(false);
      expect(issue?.comments.at(-1)).toContain('`block` solo vale junto a');
      expect(dilemmas.done).toEqual([]);
    },
  );

  it('should let them create again once the team labels the closed issue, and only once', async () => {
    // Arrange
    const { flag, report, sync, tracker, dilemmas, blocking } = setUp();
    await flag();
    await report('TestDilemma');
    await sync();
    tracker.decide(1, { label: ['reject', 'block'], comment: REASONS });
    tracker.decide(2, { label: ['withdraw', 'block'], comment: REASONS });
    await sync();
    await tracker.label(1, 'unblock');

    // Act
    await sync();
    await sync();

    // Assert
    expect(dilemmas.done.filter((done) => done === 'unblock TestCreator')).toHaveLength(1);
    expect(tracker.issues()[0]?.comments.at(-1)).toContain('Bloqueo levantado');
    expect(await blocking.execute()).toEqual([]);
  });
});
