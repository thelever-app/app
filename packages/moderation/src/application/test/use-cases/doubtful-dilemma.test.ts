import { describe, expect, it } from 'vitest';
import { ReceiveDoubtfulDilemmaUseCase } from '../../use-cases/receive-doubtful-dilemma.use-case.ts';
import { SendIssueEventUseCase } from '../../use-cases/send-issue-event.use-case.ts';
import { ReadDecisionUseCase } from '../../use-cases/read-decision.use-case.ts';
import { GetUndecidedIssuesUseCase } from '../../use-cases/get-undecided-issues.use-case.ts';
import { AT, moderationTestPorts } from '../moderation-test-ports.ts';

const REASONS = 'Hechos: TestFacts\nRegla: 4.2';

function setUp() {
  const ports = moderationTestPorts();
  ports.accounts.set('TestCreator', 'creator@example.com');
  const receive = new ReceiveDoubtfulDilemmaUseCase(ports);
  const send = new SendIssueEventUseCase(ports);
  const read = new ReadDecisionUseCase(ports);
  const undecided = new GetUndecidedIssuesUseCase(ports.issues);
  return {
    ...ports,
    flag: (change: object = {}) =>
      receive.execute({
        dilemmaId: 'TestPrivate',
        version: 2,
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
