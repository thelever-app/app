import { type Entry, Issue } from '../../domain/entities/issue.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { IssueContent } from '../../domain/vos/issue-content.vo.ts';
import type { IssueRepository } from '../ports/issue-repository.port.ts';
import type { Outbox } from '../ports/outbox.port.ts';

export interface ReceivePorts {
  readonly issues: IssueRepository;
  readonly outbox: Outbox;
  readonly idGenerator: IdGenerator;
}

/**
 * The entry goes on the issue of its content the team has not decided on, or opens one. Enough
 * reports hide the dilemma at once, which whoever receives entries of dilemmas says how; the issue
 * and its events are kept in the same command.
 */
export async function receiveEntry(
  { issues, outbox, idGenerator }: ReceivePorts,
  content: IssueContent,
  entry: Entry,
  at: Date,
  hide?: (dilemmaId: string) => Promise<void>,
): Promise<void> {
  const undecided = content.kind === 'reference' ? undefined : await issues.undecidedOf(content);
  const issue = undecided ?? Issue.openWith(idGenerator.generate(), content, entry, at);
  if (undecided) undecided.receive(entry);
  const events = issue.pullEvents();
  if (content.kind === 'dilemma' && events.some(({ type }) => type === 'hidden')) {
    await hide?.(content.dilemmaId);
  }
  await issues.save(issue);
  await outbox.add(issue.id, events);
}
