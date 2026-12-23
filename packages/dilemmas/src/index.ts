/**
 * @thelever-app/dilemmas
 *
 * The Dilemmas bounded context: each dilemma with its immutable versions, its options, its category,
 * its tags, its minimum age and its translations, each one a dilemma of its own (ADR 0001).
 * Pure: no I/O. In-memory adapters live in `@thelever-app/dilemmas/in-memory`.
 */

// Domain
export {
  Dilemma,
  type Creator,
  type DilemmaSnapshot,
  type TranslatedContent,
  type Translation,
  type TranslationOf,
  type DilemmaStatus,
  type OptionSnapshot,
  type VersionSnapshot,
  type Visibility,
  type Publication,
  type Rejection,
  type FilterOutcome,
  type PlayerContent,
} from './domain/entities/dilemma.ts';
export { CATEGORIES, type Category } from './domain/vos/category.vo.ts';
export { MINIMUM_AGES, type MinimumAge } from './domain/vos/minimum-age.vo.ts';
export { DILEMMA_TYPES, type DilemmaType } from './domain/vos/dilemma-type.vo.ts';
export { SCALES, type Scale } from './domain/vos/scale.vo.ts';
export { GAP_MARKER, hasGap } from './domain/vos/gap.ts';
export type { IdGenerator } from './domain/ports/id-generator.port.ts';
export { MissingArgumentError } from './domain/errors/missing-argument.error.ts';
export { IdMissingError } from './domain/errors/id-missing.error.ts';
export { TextMissingError } from './domain/errors/text-missing.error.ts';
export { InvalidLanguageError } from './domain/errors/invalid-language.error.ts';
export { OptionCountError } from './domain/errors/option-count.error.ts';
export { DuplicateOptionError } from './domain/errors/duplicate-option.error.ts';
export { UnknownOptionError } from './domain/errors/unknown-option.error.ts';
export { UnknownCategoryError } from './domain/errors/unknown-category.error.ts';
export { UnknownDilemmaTypeError } from './domain/errors/unknown-dilemma-type.error.ts';
export { UnknownScaleError } from './domain/errors/unknown-scale.error.ts';
export { TagMissingError } from './domain/errors/tag-missing.error.ts';
export { TagTooLongError } from './domain/errors/tag-too-long.error.ts';
export { TagCountError } from './domain/errors/tag-count.error.ts';
export { DuplicateTagError } from './domain/errors/duplicate-tag.error.ts';
export { InvalidMinimumAgeError } from './domain/errors/invalid-minimum-age.error.ts';
export { TranslationOptionCountError } from './domain/errors/translation-option-count.error.ts';
export { SameLanguageTranslationError } from './domain/errors/same-language-translation.error.ts';
export { NotAnOriginalError } from './domain/errors/not-an-original.error.ts';
export { NotItsOriginalError } from './domain/errors/not-its-original.error.ts';
export { ArgumentsDoNotMatchOptionsError } from './domain/errors/arguments-do-not-match-options.error.ts';
export { InvalidPredictionError } from './domain/errors/invalid-prediction.error.ts';
export {
  MINIMUM_DAILY_WORLD_ANSWERS,
  MINIMUM_WORLD_ANSWERS,
} from './domain/vos/world-result.vo.ts';
export type { ArgumentsSnapshot } from './domain/vos/arguments.vo.ts';
export {
  DailyReminder,
  NOTICE_HOUR,
  NOTICES_UNOPENED_TO_TURN_OFF,
  type DailyReminderSnapshot,
} from './domain/entities/daily-reminder.ts';
export type { PushSubscriptionSnapshot } from './domain/vos/push-subscription.vo.ts';
export { InvalidTimeZoneError } from './domain/errors/invalid-time-zone.error.ts';
export { InvalidPushSubscriptionError } from './domain/errors/invalid-push-subscription.error.ts';

// Application
export type { DilemmaRepository } from './application/ports/dilemma-repository.port.ts';
export { CATALOG_ID_PATTERN, isCurated } from './application/catalog-number.ts';
export { type CatalogPlace, nextAfterPlace, placeOf } from './application/catalog-place.ts';
export type {
  CatalogCriteria,
  CatalogPage,
  CatalogQueries,
} from './application/ports/catalog-queries.port.ts';
export {
  type CandidateCriteria,
  type DilemmaCandidate,
  type DilemmaContent,
  type DilemmaCriteria,
  type DilemmaPage,
  type DilemmaQueries,
  type DilemmaSummary,
  type PageRequest,
  type PlayedBy,
  statusesOf,
  WORD_SIMILARITY,
} from './application/ports/dilemma-queries.port.ts';
export { DilemmaNotFoundError } from './application/errors/dilemma-not-found.error.ts';
export { DilemmaOnlyForAdultsError } from './application/errors/dilemma-only-for-adults.error.ts';
export { AlreadyVotedError } from './application/errors/already-voted.error.ts';
export type {
  Ballot,
  WorldResultRepository,
} from './application/ports/world-result-repository.port.ts';
export {
  VoteAloneUseCase,
  type VoteAloneInput,
} from './application/use-cases/vote-alone.use-case.ts';
export {
  GetWorldResultUseCase,
  type GetWorldResultInput,
  type GetWorldResultOutput,
} from './application/use-cases/get-world-result.use-case.ts';
export { PublishWorldResultsUseCase } from './application/use-cases/publish-world-results.use-case.ts';
export { InvalidPageError } from './application/errors/invalid-page.error.ts';
export {
  GetDilemmasUseCase,
  type GetDilemmasInput,
  type GetDilemmasOutput,
} from './application/use-cases/get-dilemmas.use-case.ts';
export {
  type ModerateDilemma,
  type ModerateDilemmaInput,
  ModerateDilemmaUseCase,
  type ModerationAction,
} from './application/use-cases/moderate-dilemma.use-case.ts';
export {
  type FindDilemmaFamily,
  FindDilemmaFamilyUseCase,
} from './application/use-cases/find-dilemma-family.use-case.ts';
export {
  type FindDilemmaOfReference,
  FindDilemmaOfReferenceUseCase,
} from './application/use-cases/find-dilemma-of-reference.use-case.ts';
export {
  ImportCatalogUseCase,
  type ImportCatalogOutput,
} from './application/use-cases/import-catalog.use-case.ts';
export type {
  CuratedArguments,
  CuratedCatalog,
  CuratedCatalogContent,
  CuratedDilemma,
  UnreadableDilemma,
} from './application/ports/curated-catalog.port.ts';
export type { TranslatableContent, Translator } from './application/ports/translator.port.ts';
export { CatalogImportFailedError } from './application/errors/catalog-import-failed.error.ts';
export {
  SearchDilemmasUseCase,
  type SearchDilemmasInput,
  type SearchDilemmasOutput,
} from './application/use-cases/search-dilemmas.use-case.ts';
export {
  GetDilemmaPreviewUseCase,
  type GetDilemmaPreviewInput,
  type GetDilemmaPreviewOutput,
} from './application/use-cases/get-dilemma-preview.use-case.ts';
export {
  GetPublicCatalogUseCase,
  type GetPublicCatalogOutput,
  type PublicDilemma,
} from './application/use-cases/get-public-catalog.use-case.ts';
export {
  FindCandidatesUseCase,
  type FindCandidatesInput,
  type FindCandidatesOutput,
} from './application/use-cases/find-candidates.use-case.ts';
export {
  type DilemmasData,
  type EraseDilemmasData,
  EraseDilemmasDataUseCase,
  type ExportDilemmasData,
  ExportDilemmasDataUseCase,
} from './application/use-cases/dilemmas-personal-data.use-case.ts';
export {
  DAILY_AMBIENCES,
  dailyAmbienceOf,
  type DailyAmbience,
} from './domain/services/daily-dilemma.ts';
export { NotADailyDilemmaError } from './domain/errors/not-a-daily-dilemma.error.ts';
export { NotTodayError } from './application/errors/not-today.error.ts';
export { NoDailyDilemmaError } from './application/errors/no-daily-dilemma.error.ts';
export type { Clock } from './application/ports/clock.port.ts';
export type {
  DailySchedule,
  ScheduledDailyDilemma,
} from './application/ports/daily-schedule.port.ts';
export type {
  DailyVote,
  DailyVoteRepository,
} from './application/ports/daily-vote-repository.port.ts';
export {
  GetDailyDilemmasUseCase,
  type DailyDilemmaOutput,
  type GetDailyDilemmasInput,
} from './application/use-cases/get-daily-dilemmas.use-case.ts';
export {
  GetDailyClassicDilemmaUseCase,
  type DailyClassicDilemmaOutput,
} from './application/use-cases/get-daily-classic-dilemma.use-case.ts';
export {
  CastDailyVoteUseCase,
  type CastDailyVoteInput,
  type CastDailyVoteOutput,
} from './application/use-cases/cast-daily-vote.use-case.ts';
export type { WorldOutcome } from './application/world-outcome.ts';
export {
  FindScheduledDailyDilemmaUseCase,
  type ScheduledDailyDilemmaOutput,
} from './application/use-cases/find-scheduled-daily-dilemma.use-case.ts';
export { FindDailyVoteUseCase } from './application/use-cases/find-daily-vote.use-case.ts';
export {
  ReadDailyDilemmaUseCase,
  type DailyDilemmaReading,
} from './application/use-cases/read-daily-dilemma.use-case.ts';
export { ForgetEndedDailyVotesUseCase } from './application/use-cases/forget-ended-daily-votes.use-case.ts';
export { ForgetPastDailyRequestsUseCase } from './application/use-cases/forget-past-daily-requests.use-case.ts';
export { ForgetDailyVotesOfUseCase } from './application/use-cases/forget-daily-votes-of.use-case.ts';
export { PublishDailyWorldResultsUseCase } from './application/use-cases/publish-daily-world-results.use-case.ts';
export { MergeIdentityUseCase } from './application/use-cases/merge-identity.use-case.ts';
export type { DailyReminderRepository } from './application/ports/daily-reminder-repository.port.ts';
export type { DailyNotice, NoticeOutcome, Notifier } from './application/ports/notifier.port.ts';
export type { LeaguesWaiting } from './application/ports/leagues-waiting.port.ts';
export {
  GetDailyReminderUseCase,
  OfferDailyReminderUseCase,
  type OfferDailyReminderInput,
  RecordDailyReminderOpenedUseCase,
  TurnOffDailyReminderUseCase,
  TurnOnDailyReminderUseCase,
  type TurnOnDailyReminderInput,
} from './application/use-cases/daily-reminder.use-cases.ts';
export {
  SendDailyRemindersUseCase,
  type SendDailyRemindersOutput,
} from './application/use-cases/send-daily-reminders.use-case.ts';

// World ranking
export { WorldNickname, type WorldNicknameSnapshot } from './domain/entities/world-nickname.ts';
export { WorldNicknameMissingError } from './domain/errors/world-nickname-missing.error.ts';
export { weekOf, lastDayOf, previousWeekOf } from './domain/services/world-week.ts';
export type {
  WorldPoints,
  WorldPointsRepository,
} from './application/ports/world-points-repository.port.ts';
export type {
  WorldRankingQueries,
  WorldStanding,
} from './application/ports/world-ranking-queries.port.ts';
export type { WorldNicknameRepository } from './application/ports/world-nickname-repository.port.ts';
export {
  WORLD_NICKNAME_REPORT_REASONS,
  type WorldNicknameReport,
  type WorldNicknameReportReason,
  type WorldNicknameReports,
} from './application/ports/world-nickname-reports.port.ts';
export {
  ChooseWorldNicknameUseCase,
  ForgetClosedWorldWeeksUseCase,
  GetWorldRankingUseCase,
  type GetWorldRankingInput,
  type GetWorldRankingOutput,
  PredictTheWorldUseCase,
  CanPredictTheWorldUseCase,
  ReportWorldNicknameUseCase,
  ScoreWorldPointsUseCase,
  WithdrawWorldNicknameUseCase,
  WORLD_RANKING_FIRST_PLACES,
  type WorldNicknameOutput,
} from './application/use-cases/world-ranking.use-cases.ts';
export { ForgetWorldRankingOfUseCase } from './application/use-cases/forget-world-ranking-of.use-case.ts';
export { NoDailyVoteError } from './application/errors/no-daily-vote.error.ts';
export { WorldAlreadyPredictedError } from './application/errors/world-already-predicted.error.ts';
export { WorldNicknameNotFoundError } from './application/errors/world-nickname-not-found.error.ts';
export { WorldRankingOnlyForAdultsError } from './application/errors/world-ranking-only-for-adults.error.ts';
export { WorldResultAlreadySeenError } from './application/errors/world-result-already-seen.error.ts';
export type {
  DilemmaReviewer,
  Review,
  ReviewClassification,
  ReviewedContent,
  ReviewReason,
  SpellingCorrection,
} from './application/ports/dilemma-reviewer.port.ts';
export type { RecentReviews } from './application/ports/recent-reviews.port.ts';
export type { DailyRequestKind, DailyRequests } from './application/ports/daily-requests.port.ts';
export { DailyLimitReachedError } from './application/errors/daily-limit-reached.error.ts';
export { AutomaticFilterUnavailableError } from './application/errors/automatic-filter-unavailable.error.ts';
export { TranslatorUnavailableError } from './application/errors/translator-unavailable.error.ts';
export type {
  DoubtfulDilemmas,
  DoubtfulVersion,
  ReviewPurpose,
} from './application/ports/doubtful-dilemmas.port.ts';
export type { PrivateDilemmaRounds } from './application/ports/private-dilemma-rounds.port.ts';
export type { ReportedDilemmas } from './application/ports/reported-dilemmas.port.ts';
export type {
  CountedDilemma,
  LikesAndAnswers,
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PlayerLike,
} from './application/ports/played-dilemmas.port.ts';
export {
  type CatalogRow,
  type ExploreCatalogInput,
  type ExploreCatalogOutput,
  ExploreCatalogUseCase,
} from './application/use-cases/explore-catalog.use-case.ts';
export {
  type CatalogDilemma,
  type GetCatalogDilemmaInput,
  GetCatalogDilemmaUseCase,
} from './application/use-cases/get-catalog-dilemma.use-case.ts';
export {
  type LikeableFromCatalog,
  LikeableFromCatalogUseCase,
} from './application/use-cases/likeable-from-catalog.use-case.ts';
export {
  CATALOG_LIKE_WEIGHT,
  CONFIDENCE_QUANTILE,
  GAME_LIKE_WEIGHT,
  Rating,
} from './domain/vos/rating.vo.ts';
export { DilemmaRejectedByFilterError } from './application/errors/dilemma-rejected-by-filter.error.ts';
export { AdultsOnlyDilemmaForAMinorError } from './application/errors/adults-only-dilemma-for-a-minor.error.ts';
export { DilemmaInPlayError } from './application/errors/dilemma-in-play.error.ts';
export type { Transaction } from './application/ports/transaction.port.ts';
export { NotADilemmaOfAPlayerError } from './domain/errors/not-a-dilemma-of-a-player.error.ts';
export { DilemmaNotPublishableError } from './domain/errors/dilemma-not-publishable.error.ts';
export {
  type PreviewDilemmaInput,
  type PreviewDilemmaOutput,
  PreviewDilemmaUseCase,
} from './application/use-cases/preview-dilemma.use-case.ts';
export {
  type SaveDilemmaInput,
  type SaveDilemmaOutput,
  SaveDilemmaUseCase,
} from './application/use-cases/save-dilemma.use-case.ts';
export {
  type ApproveDilemmaVersion,
  ApproveDilemmaVersionUseCase,
  type DecideDilemmaVersionInput,
  type RejectDilemmaVersion,
  RejectDilemmaVersionUseCase,
} from './application/use-cases/decide-dilemma-version.use-cases.ts';
export {
  type DiscardDilemmaChangesInput,
  DiscardDilemmaChangesUseCase,
} from './application/use-cases/discard-dilemma-changes.use-case.ts';
export {
  type DeleteDilemmaInput,
  DeleteDilemmaUseCase,
} from './application/use-cases/delete-dilemma.use-case.ts';
export {
  ListMyDilemmasUseCase,
  type MyDilemmaStatus,
  type MyDilemmaSummary,
} from './application/use-cases/list-my-dilemmas.use-case.ts';
export {
  GetMyDilemmaUseCase,
  type MyDilemma,
  type MyDilemmaVersion,
  type MyTranslation,
} from './application/use-cases/get-my-dilemma.use-case.ts';
export type { ExplorationProgress } from './application/public-counts.ts';
export {
  type PublishDilemmaInput,
  type PublishDilemmaOutput,
  PublishDilemmaUseCase,
} from './application/use-cases/publish-dilemma.use-case.ts';
export {
  CancelPublicationUseCase,
  type ChangeVisibilityInput,
  MakeDilemmaPrivateUseCase,
} from './application/use-cases/change-visibility.use-cases.ts';
export {
  type CorrectTranslationInput,
  CorrectTranslationUseCase,
} from './application/use-cases/correct-translation.use-case.ts';
export {
  type EvaluateExplorationOutput,
  EvaluateExplorationUseCase,
  type ExplorationRules,
} from './application/use-cases/evaluate-exploration.use-case.ts';
export {
  type BlockCreatorOf,
  BlockCreatorOfUseCase,
  GetCreatorBlockUseCase,
  type UnblockCreator,
  UnblockCreatorUseCase,
} from './application/use-cases/block-creators.use-cases.ts';
export type { BlockedCreators } from './application/ports/blocked-creators.port.ts';
export { CreatorBlockedError } from './application/errors/creator-blocked.error.ts';
export { PublishingOnlyForAdultsError } from './application/errors/publishing-only-for-adults.error.ts';
export { TranslationChangesTheDilemmaError } from './application/errors/translation-changes-the-dilemma.error.ts';
export { DilemmaChangedMeanwhileError } from './application/errors/dilemma-changed-meanwhile.error.ts';
export { ExpiringRecentReviews } from './adapters/process/expiring-recent-reviews.ts';
