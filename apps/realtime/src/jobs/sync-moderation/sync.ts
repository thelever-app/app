import type { Logger } from '@thelever-app/db';
import {
  type GetBlockingIssuesUseCase,
  type GetUndecidedIssuesUseCase,
  type ReadDecisionUseCase,
  type ReadUnblockUseCase,
  SendingIssueEventFailedError,
  type SendIssueEventUseCase,
} from '@thelever-app/moderation';

/** What a run of the job needs. */
export interface ModerationSync {
  readonly sendIssueEvent: Pick<SendIssueEventUseCase, 'execute'>;
  readonly getUndecidedIssues: Pick<GetUndecidedIssuesUseCase, 'execute'>;
  readonly readDecision: Pick<ReadDecisionUseCase, 'execute'>;
  readonly getBlockingIssues: Pick<GetBlockingIssuesUseCase, 'execute'>;
  readonly readUnblock: Pick<ReadUnblockUseCase, 'execute'>;
  /** Each event and each decision in a transaction of its own. */
  readonly runCommand: <T>(command: () => Promise<T>) => Promise<T>;
  readonly logger: Logger;
}

/**
 * One run of the job: the outbox first, so every issue is in the repository with all it has to
 * say; then the decision of each undecided issue, whether the team unblocked the creator an issue
 * keeps blocked, and the outbox again, for the emails of the decisions. A decision or an event that fails is logged and the rest go on: the run fails at the
 * end, so the next one tries it again and the alert of the job fires. After an event that fails,
 * the later ones of its issue wait for the next run, since they may need it; those of the other
 * issues go.
 */
export async function syncModeration({
  sendIssueEvent,
  getUndecidedIssues,
  readDecision,
  getBlockingIssues,
  readUnblock,
  runCommand,
  logger,
}: ModerationSync): Promise<{ readonly sent: number; readonly read: number }> {
  let sent = 0;
  let failed: unknown;
  const skipping = new Set<string>();
  const sendAll = async () => {
    for (;;) {
      try {
        if (!(await runCommand(() => sendIssueEvent.execute(skipping)))) return;
        sent += 1;
      } catch (error) {
        if (!(error instanceof SendingIssueEventFailedError)) throw error;
        logger.error('sending an event of an issue failed', error.cause, {
          issueId: error.issueId,
        });
        skipping.add(error.issueId);
        failed ??= error;
      }
    }
  };
  await sendAll();
  const readEach = async (
    issueIds: readonly string[],
    read: (issueId: string) => Promise<void>,
    failure: string,
  ) => {
    for (const issueId of issueIds) {
      try {
        await runCommand(() => read(issueId));
      } catch (error) {
        logger.error(failure, error, { issueId });
        failed ??= error;
      }
    }
  };
  const issueIds = await getUndecidedIssues.execute();
  // Those an earlier run closed: one closed now has nothing else to read until the next run.
  const blocking = await getBlockingIssues.execute();
  await readEach(
    issueIds,
    (issueId) => readDecision.execute(issueId),
    'reading the decision on an issue failed',
  );
  await readEach(
    blocking,
    (issueId) => readUnblock.execute(issueId),
    'reading whether the team unblocked a creator failed',
  );
  await sendAll();
  logger.info('moderation synced', { sent, read: issueIds.length });
  if (failed !== undefined) throw failed;
  return { sent, read: issueIds.length };
}
