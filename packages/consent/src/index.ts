/**
 * @thelever-app/consent
 *
 * The Consent context: the legal documents the first access asks for, in their versions, and the
 * version each identity accepted or withdrew; who objects to product analytics; and what each
 * adult answered to the research question, with the research id its research records carry.
 */
export {
  Acceptances,
  type Acceptance,
  type AcceptancesSnapshot,
} from './domain/entities/acceptances.ts';
export {
  currentVersionOf,
  LEGAL_DOCUMENTS,
  type LegalDocument,
  type LegalDocumentVersion,
  PUBLISHED_VERSIONS,
  type PublishedVersions,
  versionRequiredOf,
} from './domain/vos/legal-document.vo.ts';
export {
  type ConsentGrant,
  ResearchConsent,
  type ResearchConsentSnapshot,
  type RetiredResearchId,
} from './domain/entities/research-consent.ts';
export {
  DATASET_CONSENT_VERSIONS,
  DATASET_CONSENTS,
  type DatasetConsent,
  type DatasetConsentVersions,
} from './domain/vos/dataset-consent.vo.ts';
export { LicenceNeedsResearchError } from './domain/errors/licence-needs-research.error.ts';
export { UnderEighteenError } from './domain/errors/under-eighteen.error.ts';
export type { Clock } from './domain/ports/clock.port.ts';
export { NotCurrentVersionError } from './domain/errors/not-current-version.error.ts';
export { NotWithdrawableError } from './domain/errors/not-withdrawable.error.ts';
export type { AcceptanceRepository } from './application/ports/acceptance-repository.port.ts';
export type { AnalyticsObjectionRepository } from './application/ports/analytics-objection-repository.port.ts';
export type { AnalyticsEvents } from './application/ports/analytics-events.port.ts';
export type { DeletionLog } from './application/ports/deletion-log.port.ts';
export type { GameData } from './application/ports/game-data.port.ts';
export type { ResearchConsentRepository } from './application/ports/research-consent-repository.port.ts';
export type { ResearchDataset } from './application/ports/research-dataset.port.ts';
export type { ResearchIds } from './application/ports/research-ids.port.ts';
export type { Ages } from './application/ports/ages.port.ts';
export {
  CONSENT_MOMENTS,
  type ConsentCount,
  type ConsentCounters,
  type ConsentMoment,
  type ConsentOutcome,
} from './application/ports/consent-counters.port.ts';
export type { ConsentView } from './application/consent-view.ts';
export type { ResearchConsentView } from './application/research-consent-view.ts';
export {
  type AnswerResearchQuestionInput,
  AnswerResearchQuestionUseCase,
} from './application/use-cases/answer-research-question.use-case.ts';
export {
  type GetResearchConsent,
  GetResearchConsentUseCase,
} from './application/use-cases/get-research-consent.use-case.ts';
export {
  type FindResearchId,
  FindResearchIdUseCase,
  type ListResearchIds,
  ListResearchIdsUseCase,
  type StandingResearchConsent,
} from './application/use-cases/find-research-id.use-case.ts';
export {
  TakeOutOfTheDatasetUseCase,
  type TakeOutOfTheDatasetOutput,
} from './application/use-cases/take-out-of-the-dataset.use-case.ts';
export {
  type WithdrawDatasetConsentAgain,
  WithdrawDatasetConsentAgainUseCase,
} from './application/use-cases/withdraw-dataset-consent-again.use-case.ts';
export { ShowResearchReminderUseCase } from './application/use-cases/show-research-reminder.use-case.ts';
export { CopyResearchConsentUseCase } from './application/use-cases/copy-research-consent.use-case.ts';
export {
  AcceptDocumentUseCase,
  type AcceptDocumentInput,
} from './application/use-cases/accept-document.use-case.ts';
export {
  type GetConsent,
  GetConsentUseCase,
} from './application/use-cases/get-consent.use-case.ts';
export { WithdrawGameConsentUseCase } from './application/use-cases/withdraw-game-consent.use-case.ts';
export { ObjectToAnalyticsUseCase } from './application/use-cases/object-to-analytics.use-case.ts';
export { LiftAnalyticsObjectionUseCase } from './application/use-cases/lift-analytics-objection.use-case.ts';
export {
  type ObjectsToAnalytics,
  ObjectsToAnalyticsUseCase,
} from './application/use-cases/objects-to-analytics.use-case.ts';
export {
  type ConsentData,
  type EraseConsentData,
  EraseConsentDataUseCase,
  type ExportConsentData,
  ExportConsentDataUseCase,
} from './application/use-cases/consent-personal-data.use-case.ts';
export { MergeIdentityUseCase } from './application/use-cases/merge-identity.use-case.ts';
export { CopyConsentUseCase } from './application/use-cases/copy-consent.use-case.ts';
