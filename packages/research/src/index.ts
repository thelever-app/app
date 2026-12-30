/**
 * @thelever-app/research
 *
 * The research dataset: the consent gate, which is the only way into it, and where it is kept.
 */
export { type Clock } from './application/ports/clock.port.ts';
export { type Contributors } from './application/ports/contributors.port.ts';
export { type GateLog, type LoggedDecision } from './application/ports/gate-log.port.ts';
export { type References } from './application/ports/references.port.ts';
export {
  type ResearchRecord,
  type ResearchRecords,
} from './application/ports/research-records.port.ts';
export { ContributeGamesUseCase } from './application/use-cases/contribute-games.use-case.ts';
export { ContributeVoteAloneUseCase } from './application/use-cases/contribute-vote-alone.use-case.ts';
export {
  DeleteOldResearchRecordsUseCase,
  RESEARCH_RECORDS_KEPT_YEARS,
} from './application/use-cases/delete-old-research-records.use-case.ts';
export {
  DeleteResearchRecordsUseCase,
  ExportResearchRecordsUseCase,
} from './application/use-cases/research-personal-data.use-case.ts';
export { type Contributor, type LeftOutReason } from './domain/contributor.ts';
export { type GateDecision } from './domain/services/consent-gate.ts';
export * from './published.ts';
export type { ResearchEvent } from '@thelever-app/events';
