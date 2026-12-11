import { describe, expect, it } from 'vitest';
import { GetUndecidedIssuesUseCase } from '../../use-cases/get-undecided-issues.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import { ReadDecisionUseCase } from '../../use-cases/read-decision.use-case.ts';
import { ReceiveDilemmaReportUseCase } from '../../use-cases/receive-dilemma-report.use-case.ts';
import { SendIssueEventUseCase } from '../../use-cases/send-issue-event.use-case.ts';
import { AT, moderationTestPorts } from '../moderation-test-ports.ts';

const REASONS = 'Hechos: TestFacts\nRegla: 4.2';

function setUp() {
  const ports = moderationTestPorts();
  const report = new ReceiveDilemmaReportUseCase(ports);
  const send = new SendIssueEventUseCase(ports);
  const read = new ReadDecisionUseCase(ports);
  const undecided = new GetUndecidedIssuesUseCase(ports.issues);
  return {
    ...ports,
    merge: new MergeIdentityUseCase(ports),
    reportDilemma: (identity: string, dilemmaId = 'TestDilemma') =>
      report.execute({
        dilemmaId,
        version: 3,
        reason: 'offensive',
        comment: 'TestComment',
        language: 'fr',
        identity,
        reportedAt: AT,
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

describe('MergeIdentityUseCase', () => {
  it('should give the account what the device reported, so the decision goes to the account', async () => {
    // Arrange
    const { merge, reportDilemma, notices, tracker, issues, sync } = setUp();
    await reportDilemma('uid-phone');
    await sync();

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });
    tracker.decide(1, { label: 'withdraw', comment: REASONS });
    await sync();

    // Assert
    expect(issues.all()[0]?.dilemmaReports.map(({ identity }) => identity)).toEqual([
      'uid-account',
    ]);
    expect(await notices.allOf('uid-account')).toHaveLength(1);
    expect(await notices.allOf('uid-phone')).toEqual([]);
  });

  it('should give the account the notices the device has not seen, and leave the ones it saw', async () => {
    // Arrange
    const { merge, reportDilemma, notices, tracker, sync } = setUp();
    await reportDilemma('uid-phone', 'TestSeen');
    await reportDilemma('uid-phone', 'TestUnseen');
    await sync();
    tracker.decide(1, { label: 'withdraw', comment: REASONS });
    await sync();
    const [seen] = await notices.unseenOf('uid-phone');
    seen?.seen(AT);
    if (seen) await notices.save(seen);
    tracker.decide(2, { label: 'withdraw', comment: REASONS });
    await sync();

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await notices.unseenOf('uid-account')).toHaveLength(1);
    expect(await notices.allOf('uid-phone')).toEqual([seen]);
  });
});
