/**
 * @thelever-app/game
 *
 * The Game bounded context: rooms, games, the decision phase and their use cases (ADR 0001).
 * Pure: no I/O. Adapters implement its ports; in-memory ones live in `@thelever-app/game/in-memory`.
 * It knows nothing about research data.
 */

// Domain
export { Player, type PlayerSnapshot } from './domain/entities/player.ts';
export {
  Room,
  MAXIMUM_PLAYERS,
  MINIMUM_PLAYERS,
  MINIMUM_PLAYERS_FOR_THE_GAP,
  CLOSES_WITH_NOBODY_CONNECTED_AFTER_MS,
  type RoomSnapshot,
  type LobbyDilemma,
  type ChosenDilemma,
  type RoundChange,
  type RoomSettingsChanges,
  type ExpelledSnapshot,
  type RequestToComeBackStatus,
  REQUEST_TO_COME_BACK_LASTS_MS,
} from './domain/entities/room.ts';
export {
  ANY_CONTENT,
  CONTENT_AGES,
  CONTENT_COMPROMISING,
  DILEMMA_ORIGINS,
  isAnyContent,
  isOfContent,
  randomRound,
  type ContentAge,
  type ContentCompromising,
  type DilemmaOrigin,
  type RoundContent,
  type RoundSnapshot,
  type SentRoundSnapshot,
} from './domain/vos/round.vo.ts';
export {
  Game,
  type GameDilemma,
  type PlayedDilemma,
  type GameSettings,
  type GameSnapshot,
  type RoundPhase,
  type Round,
  type RevealedBy,
  type DilemmaReveal,
  MINIMUM_VOTES_TO_SHOW,
  type DidNotVoteReason,
  type AnswerDraft,
  type GameStage,
  type GameStageState,
  type Reaction,
  type ReactionTarget,
  type DilemmaPlay,
} from './domain/entities/game.ts';
export {
  DistributionPredictionVO,
  SHARE_STEP,
  type PredictedShare,
} from './domain/vos/distribution-prediction.vo.ts';
export type { RankedPlayer } from './domain/services/rank-by-points.ts';
export {
  TITLES,
  MINIMUM_VOTED_FOR_A_TITLE,
  type Title,
  type TitleHolder,
  type GameTitle,
  type KnownBest,
  type GameResults,
} from './domain/services/game-results.ts';
export { NicknameVO } from './domain/vos/nickname.vo.ts';
export { RoomCodeVO } from './domain/vos/room-code.vo.ts';
export {
  RoomSettingsVO,
  PlaySettingsVO,
  type PlaySettingsSnapshot,
  DILEMMA_LANGUAGES,
  TIMES_PER_DILEMMA_IN_SECONDS,
  MINIMUM_ROUNDS,
  MAXIMUM_ROUNDS,
  DEFAULT_ROUNDS,
  type RoomSettingsSnapshot,
  type RoomVariant,
  type DilemmaLanguage,
  type TimePerDilemmaSeconds,
} from './domain/vos/room-settings.vo.ts';
export { CATEGORIES, isCategory, type Category } from './domain/vos/category.vo.ts';
export {
  AMBIENCES,
  ambienceOf,
  configurationOf,
  keptForANewRoom,
  playSettingsOf,
  settingsOf,
  type Ambience,
  type AmbienceConfiguration,
  type AmbienceOrCustom,
  type KeptSettings,
} from './domain/vos/ambience.vo.ts';
export {
  DILEMMA_TYPES,
  SCALES,
  type DilemmaType,
  type Scale,
  type CandidateDilemma,
} from './domain/vos/classification.vo.ts';
export {
  composeGame,
  drawKey,
  categoriesToDraw,
  fixedDilemmaIds,
  type CategoriesDraw,
  type Candidates,
  type ComposedDilemma,
  type ExplorationSlots,
} from './domain/services/compose-game.ts';
export type { Seal, VotePrediction, AnswerProps } from './domain/vos/answer.vo.ts';
export { MAXIMUM_POINTS } from './domain/services/score-distribution-prediction.ts';
export type { DomainEvent } from './domain/events/domain-event.ts';
export { ProgressUpdatedEvent } from './domain/events/progress-updated.event.ts';
export { ConnectionChangedEvent } from './domain/events/connection-changed.event.ts';
export { LobbyChangedEvent, type LobbyChange } from './domain/events/lobby-changed.event.ts';
export { DilemmaRevealedEvent } from './domain/events/dilemma-revealed.event.ts';
export { RoundStartedEvent } from './domain/events/round-started.event.ts';
export { ReadyToMoveOnChangedEvent } from './domain/events/ready-to-move-on-changed.event.ts';
export { AnsweredCountChangedEvent } from './domain/events/answered-count-changed.event.ts';
export { GameForTomorrowSentEvent } from './domain/events/game-for-tomorrow-sent.event.ts';
export { HostChangedEvent } from './domain/events/host-changed.event.ts';
export { PlayerLeftEvent } from './domain/events/player-left.event.ts';
export { PlayerJoinedLateEvent } from './domain/events/player-joined-late.event.ts';
export { GameStageChangedEvent } from './domain/events/game-stage-changed.event.ts';
export { ReactionsChangedEvent } from './domain/events/reactions-changed.event.ts';
export { DilemmaLikedEvent } from './domain/events/dilemma-liked.event.ts';
export { DilemmaUnlikedEvent } from './domain/events/dilemma-unliked.event.ts';
export type { IdGenerator } from './domain/ports/id-generator.port.ts';
export type { Randomness } from './domain/ports/randomness.port.ts';
export type { Clock } from './domain/ports/clock.port.ts';
export type { LinkIdGenerator } from './domain/ports/link-id-generator.port.ts';
export { MissingArgumentError } from './domain/errors/missing-argument.error.ts';
export { IdMissingError } from './domain/errors/id-missing.error.ts';
export { NicknameMissingError } from './domain/errors/nickname-missing.error.ts';
export { HostMissingError } from './domain/errors/host-missing.error.ts';
export { DilemmasMissingError } from './domain/errors/dilemmas-missing.error.ts';
export { VoteMissingError } from './domain/errors/vote-missing.error.ts';
export { DecisionPhaseNotStartedError } from './domain/errors/decision-phase-not-started.error.ts';
export { PlayerNotInGameError } from './domain/errors/player-not-in-game.error.ts';
export { PlayerNotInRoomError } from './domain/errors/player-not-in-room.error.ts';
export { DilemmaNotInGameError } from './domain/errors/dilemma-not-in-game.error.ts';
export { DuplicateDilemmaError } from './domain/errors/duplicate-dilemma.error.ts';
export { PlayersMissingError } from './domain/errors/players-missing.error.ts';
export { DecisionPhaseAlreadyStartedError } from './domain/errors/decision-phase-already-started.error.ts';
export { OptionsMissingError } from './domain/errors/options-missing.error.ts';
export { InvalidDilemmaVersionError } from './domain/errors/invalid-dilemma-version.error.ts';
export { OptionNotInDilemmaError } from './domain/errors/option-not-in-dilemma.error.ts';
export { DilemmaNotInRoundError } from './domain/errors/dilemma-not-in-round.error.ts';
export { DilemmaNotRevealedError } from './domain/errors/dilemma-not-revealed.error.ts';
export { PlayerLeftGameError } from './domain/errors/player-left-game.error.ts';
export { InvalidRoomCodeError } from './domain/errors/invalid-room-code.error.ts';
export { InvalidRoomSettingError } from './domain/errors/invalid-room-setting.error.ts';
export { NotHostError } from './domain/errors/not-host.error.ts';
export { GameInProgressError } from './domain/errors/game-in-progress.error.ts';
export { RoomFullError } from './domain/errors/room-full.error.ts';
export { AdultsOnlyRoomError } from './domain/errors/adults-only-room.error.ts';
export { MinorInRoomError } from './domain/errors/minor-in-room.error.ts';
export { RoomClosedError } from './domain/errors/room-closed.error.ts';
export { PlayerExpelledError } from './domain/errors/player-expelled.error.ts';
export { NicknameAndAvatarTakenError } from './domain/errors/nickname-and-avatar-taken.error.ts';
export { NotEnoughPlayersError } from './domain/errors/not-enough-players.error.ts';
export { RoundNotFoundError } from './domain/errors/round-not-found.error.ts';
export { RandomRoundError } from './domain/errors/random-round.error.ts';
export { RoundOfAnotherPlayerError } from './domain/errors/round-of-another-player.error.ts';
export { RoundTakenError } from './domain/errors/round-taken.error.ts';
export { NotChooserError } from './domain/errors/not-chooser.error.ts';
export { DilemmaNotSuitableError } from './domain/errors/dilemma-not-suitable.error.ts';
export { HostCannotBeExpelledError } from './domain/errors/host-cannot-be-expelled.error.ts';
export { DecisionPhaseOverError } from './domain/errors/decision-phase-over.error.ts';
export { PredictionsNotAllowedError } from './domain/errors/predictions-not-allowed.error.ts';
export { DistributionPredictionNotAllowedError } from './domain/errors/distribution-prediction-not-allowed.error.ts';
export { InvalidDistributionPredictionError } from './domain/errors/invalid-distribution-prediction.error.ts';
export { PlayerNotPredictableError } from './domain/errors/player-not-predictable.error.ts';
export { PersonInTheGapVotesError } from './domain/errors/person-in-the-gap-votes.error.ts';
export { DuplicateVotePredictionError } from './domain/errors/duplicate-vote-prediction.error.ts';
export { AnswerIncompleteError } from './domain/errors/answer-incomplete.error.ts';
export { DilemmaSkippedError } from './domain/errors/dilemma-skipped.error.ts';
export { DilemmaAlreadyReportedError } from './domain/errors/dilemma-already-reported.error.ts';
export { DilemmaNotReportedAsOffensiveError } from './domain/errors/dilemma-not-reported-as-offensive.error.ts';
export { GameNotInProgressError } from './domain/errors/game-not-in-progress.error.ts';
export { GameNotEndedError } from './domain/errors/game-not-ended.error.ts';
export { GameRoundsOverError } from './domain/errors/game-rounds-over.error.ts';
export { InvalidEmojiError } from './domain/errors/invalid-emoji.error.ts';
export { NoVoteToReactToError } from './domain/errors/no-vote-to-react-to.error.ts';
export { DilemmaAlreadyPlayedError } from './domain/errors/dilemma-already-played.error.ts';

// Application
export type { RoomRepository } from './application/ports/room-repository.port.ts';
export type { GameRepository } from './application/ports/game-repository.port.ts';
export type { PlayerNotifier } from './application/ports/player-notifier.port.ts';
export type { SealProvider } from './application/ports/seal-provider.port.ts';
export type {
  DilemmaLike,
  DilemmaLikeCounts,
  DilemmaLikes,
} from './application/ports/dilemma-likes.port.ts';
export {
  GAP_MARKER,
  type DilemmaCatalog,
  type DilemmaContent,
  type CatalogDilemma,
  type CatalogPage,
  type CandidateSearch,
  type DilemmaSearch,
  type SearchPage,
} from './application/ports/dilemma-catalog.port.ts';
export {
  REPORT_REASONS,
  type ReportReason,
  type DilemmaReport,
  type DilemmaReports,
} from './application/ports/dilemma-reports.port.ts';
export { InvalidReportReasonError } from './application/errors/invalid-report-reason.error.ts';
export { InvalidReportLanguageError } from './application/errors/invalid-report-language.error.ts';
export {
  NICKNAME_REPORT_REASONS,
  type NicknameReport,
  type NicknameReportReason,
  type NicknameReports,
} from './application/ports/nickname-reports.port.ts';
export {
  ReportNicknameUseCase,
  type ReportNicknameInput,
} from './application/use-cases/report-nickname.use-case.ts';
export {
  WithdrawNicknameUseCase,
  type WithdrawNicknameInput,
} from './application/use-cases/withdraw-nickname.use-case.ts';
export { FindNicknameOfReferenceUseCase } from './application/use-cases/find-nickname-of-reference.use-case.ts';
export { genericNickname } from './domain/vos/nickname.vo.ts';
export { RoomNotFoundError } from './application/errors/room-not-found.error.ts';
export { GameNotFoundError } from './application/errors/game-not-found.error.ts';
export { DilemmaNotFoundError } from './application/errors/dilemma-not-found.error.ts';
export { InvalidPageError } from './application/errors/invalid-page.error.ts';
export { IdentityNotInRoomError } from './application/errors/identity-not-in-room.error.ts';
export { RoomCodeNotFoundError } from './application/errors/room-code-not-found.error.ts';
export { RoomCodeUnavailableError } from './application/errors/room-code-unavailable.error.ts';
export {
  CreateRoomUseCase,
  type CreateRoomInput,
  type CreateRoomOutput,
} from './application/use-cases/create-room.use-case.ts';
export {
  JoinRoomUseCase,
  type JoinRoomInput,
  type JoinRoomOutput,
} from './application/use-cases/join-room.use-case.ts';
export {
  GetRoomPreviewUseCase,
  type GetRoomPreviewInput,
  type GetRoomPreviewOutput,
} from './application/use-cases/get-room-preview.use-case.ts';
export {
  GetRoomStateUseCase,
  type GetRoomStateInput,
  type GetRoomStateForEachInput,
  type GetRoomStateOutput,
  type LobbyRound,
  type LobbyRoundDilemma,
} from './application/use-cases/get-room-state.use-case.ts';
export {
  ChangeProfileUseCase,
  type ChangeProfileInput,
} from './application/use-cases/change-profile.use-case.ts';
export {
  AnswerRequestToComeBackUseCase,
  type AnswerRequestToComeBackInput,
  CancelRequestToComeBackUseCase,
  CheckRequestToComeBackUseCase,
  RequestToComeBackUseCase,
  type RequestToComeBackInput,
  type RequestToComeBackOutput,
} from './application/use-cases/request-to-come-back.use-case.ts';
export { NotExpelledError } from './domain/errors/not-expelled.error.ts';
export { RequestToComeBackNotFoundError } from './domain/errors/request-to-come-back-not-found.error.ts';
export { RequestsToComeBackChangedEvent } from './domain/events/requests-to-come-back-changed.event.ts';
export {
  ChangeRoomSettingsUseCase,
  type ChangeRoomSettingsInput,
} from './application/use-cases/change-room-settings.use-case.ts';
export {
  ChangeRoundsUseCase,
  type ChangeRoundsInput,
} from './application/use-cases/change-rounds.use-case.ts';
export {
  ChooseRoundDilemmaUseCase,
  type ChooseRoundDilemmaInput,
} from './application/use-cases/choose-round-dilemma.use-case.ts';
export {
  ClearRoundDilemmaUseCase,
  type ClearRoundDilemmaInput,
} from './application/use-cases/clear-round-dilemma.use-case.ts';
export {
  ExpelPlayerUseCase,
  type ExpelPlayerInput,
} from './application/use-cases/expel-player.use-case.ts';
export {
  SearchDilemmasUseCase,
  type SearchDilemmasInput,
} from './application/use-cases/search-dilemmas.use-case.ts';
export {
  StartGameUseCase,
  type StartGameInput,
  type StartGameOutput,
} from './application/use-cases/start-game.use-case.ts';
export {
  AnswerDilemmaUseCase,
  type AnswerDilemmaInput,
} from './application/use-cases/answer-dilemma.use-case.ts';
export { ReactUseCase, type ReactInput } from './application/use-cases/react.use-case.ts';
export {
  LikeDilemmaUseCase,
  type LikeDilemmaInput,
} from './application/use-cases/like-dilemma.use-case.ts';
export {
  UnlikeDilemmaUseCase,
  type UnlikeDilemmaInput,
} from './application/use-cases/unlike-dilemma.use-case.ts';
export {
  StartRematchUseCase,
  type StartRematchInput,
} from './application/use-cases/start-rematch.use-case.ts';
export {
  RestartGameUseCase,
  type RestartGameInput,
} from './application/use-cases/restart-game.use-case.ts';
export {
  ConnectPlayerUseCase,
  type ConnectPlayerInput,
  type ConnectPlayerOutput,
} from './application/use-cases/connect-player.use-case.ts';
export {
  DisconnectPlayerUseCase,
  type DisconnectPlayerInput,
} from './application/use-cases/disconnect-player.use-case.ts';
export {
  DisconnectConnectionsUseCase,
  type DisconnectConnectionsInput,
} from './application/use-cases/disconnect-connections.use-case.ts';
export {
  DeleteClosedRoomsUseCase,
  type DeleteClosedRoomsOutput,
} from './application/use-cases/delete-closed-rooms.use-case.ts';
export {
  GetGameStateUseCase,
  type GetGameStateInput,
  type GetGameStateForEachInput,
  type GetGameStateOutput,
  type GameForTomorrow,
} from './application/use-cases/get-game-state.use-case.ts';
export {
  RevealEarlyUseCase,
  type RevealEarlyInput,
} from './application/use-cases/reveal-early.use-case.ts';
export { MoveOnUseCase, type MoveOnInput } from './application/use-cases/move-on.use-case.ts';
export {
  GetReadyToMoveOnUseCase,
  type GetReadyToMoveOnInput,
} from './application/use-cases/get-ready-to-move-on.use-case.ts';
export {
  RunOutRoundUseCase,
  type RunOutRoundInput,
} from './application/use-cases/run-out-round.use-case.ts';
export {
  LeaveRoomUseCase,
  type LeaveRoomInput,
} from './application/use-cases/leave-room.use-case.ts';
export {
  ReportDilemmaUseCase,
  type ReportDilemmaInput,
} from './application/use-cases/report-dilemma.use-case.ts';
export {
  SkipDilemmaUseCase,
  type SkipDilemmaInput,
} from './application/use-cases/skip-dilemma.use-case.ts';
export type { Usage, UsageFact } from './application/ports/usage.port.ts';
export {
  type EraseGameData,
  EraseGameDataUseCase,
} from './application/use-cases/erase-game-data.use-case.ts';
export {
  type ExportLikes,
  ExportLikesUseCase,
  type ForgetLikes,
  ForgetLikesUseCase,
  type LikeData,
} from './application/use-cases/likes-personal-data.use-case.ts';

// Sent games (glossary, «Partida enviada»)
export {
  SentGame,
  DEADLINES_IN_HOURS,
  MAXIMUM_GAME_NAME_LENGTH,
  MAXIMUM_SENT_GAME_DILEMMAS,
  SENT_GAME_DILEMMAS,
  SENT_GAME_PREDICTIONS,
  PREDICTIONS_PER_DILEMMA,
  MEMBERS_TO_PREDICT_THREE_PER_DILEMMA,
  DEFAULT_DEADLINE_HOURS,
  KEPT_AFTER_CLOSING_MS,
  type ClosedBy,
  type DeadlineHours,
  type SentGameMember,
  type SentGameSettings,
  type SentGamePredictions,
  type SentGameSnapshot,
} from './domain/entities/sent-game.ts';
export { SentGameClosedError } from './domain/errors/sent-game-closed.error.ts';
export { SentGameNotClosedError } from './domain/errors/sent-game-not-closed.error.ts';
export { SentGameNotFoundError } from './domain/errors/sent-game-not-found.error.ts';
export { InvalidDeadlineError } from './domain/errors/invalid-deadline.error.ts';
export { DuplicateNicknameError } from './domain/errors/duplicate-nickname.error.ts';
export { TooManyMembersError } from './domain/errors/too-many-members.error.ts';
export { MemberClaimedError } from './domain/errors/member-claimed.error.ts';
export { NicknameInPlayError } from './domain/errors/nickname-in-play.error.ts';
export { CannotStopWaitingError } from './domain/errors/cannot-stop-waiting.error.ts';
export { ClosesTheSentGameError } from './domain/errors/closes-the-sent-game.error.ts';
export { InvalidGameNameError } from './domain/errors/invalid-game-name.error.ts';
export { NotTheSenderError } from './domain/errors/not-the-sender.error.ts';
export { SomeoneElseAnsweredError } from './domain/errors/someone-else-answered.error.ts';
export { NothingLeftToPlayError } from './domain/errors/nothing-left-to-play.error.ts';
export { SittingOutError } from './domain/errors/sitting-out.error.ts';
export { AlreadyAMemberError } from './domain/errors/already-a-member.error.ts';
export { MemberNotFoundError } from './domain/errors/member-not-found.error.ts';
export { NotAMemberError } from './domain/errors/not-a-member.error.ts';
export { DilemmaOutOfOrderError } from './domain/errors/dilemma-out-of-order.error.ts';
export { AdultsOnlySentGameError } from './domain/errors/adults-only-sent-game.error.ts';
export type { SentGameRepository } from './application/ports/sent-game-repository.port.ts';
export {
  SendGameUseCase,
  type SendGameInput,
  type SendGameOutput,
  type SentGameSettingsInput,
  type SentRoundChange,
} from './application/use-cases/send-game.use-case.ts';
export {
  GoOnTomorrowUseCase,
  type GoOnTomorrowInput,
  type GoOnTomorrowOutput,
} from './application/use-cases/go-on-tomorrow.use-case.ts';
export {
  GetSentGameUseCase,
  type GetSentGameInput,
  type GetSentGameOutput,
} from './application/use-cases/get-sent-game.use-case.ts';
export {
  LetGoOfNicknameUseCase,
  type LetGoOfNicknameInput,
} from './application/use-cases/let-go-of-nickname.use-case.ts';
export { SitOutUseCase, type SitOutInput } from './application/use-cases/sit-out.use-case.ts';
export {
  StopWaitingUseCase,
  type ManageSentGameMemberInput,
  type StopWaitingInput,
} from './application/use-cases/stop-waiting.use-case.ts';
export { WaitAgainUseCase } from './application/use-cases/wait-again.use-case.ts';
export {
  DeleteSentGameUseCase,
  type DeleteSentGameInput,
} from './application/use-cases/delete-sent-game.use-case.ts';
export { CloseNowUseCase, type CloseNowInput } from './application/use-cases/close-now.use-case.ts';
export {
  PlayAgainUseCase,
  type PlayAgainInput,
} from './application/use-cases/play-again.use-case.ts';
export {
  ListYourSentGamesUseCase,
  type ListYourSentGamesInput,
  type YourSentGame,
  type YourSentGameState,
} from './application/use-cases/list-your-sent-games.use-case.ts';
export {
  ClaimNicknameUseCase,
  type ClaimNicknameInput,
} from './application/use-cases/claim-nickname.use-case.ts';
export {
  AnswerSentDilemmaUseCase,
  type AnswerSentDilemmaInput,
} from './application/use-cases/answer-sent-dilemma.use-case.ts';
export {
  ReportSentDilemmaUseCase,
  type ReportSentDilemmaInput,
} from './application/use-cases/report-sent-dilemma.use-case.ts';
export {
  SkipSentDilemmaUseCase,
  type SkipSentDilemmaInput,
} from './application/use-cases/skip-sent-dilemma.use-case.ts';
export {
  LikeSentDilemmaUseCase,
  type LikeSentDilemmaInput,
} from './application/use-cases/like-sent-dilemma.use-case.ts';
export {
  RecordSentGameShareUseCase,
  type RecordSentGameShareInput,
} from './application/use-cases/record-sent-game-share.use-case.ts';
export {
  SearchDilemmasToSendUseCase,
  type SearchDilemmasToSendInput,
} from './application/use-cases/search-dilemmas-to-send.use-case.ts';
export {
  GetSentGamePreviewUseCase,
  type SentGamePreview,
} from './application/use-cases/get-sent-game-preview.use-case.ts';
export {
  CloseSentGamesUseCase,
  type CloseSentGamesOutput,
} from './application/use-cases/close-sent-games.use-case.ts';
export type { DilemmaRevealed } from './domain/services/dilemma-rules.ts';
export {
  INACTIVE_AFTER_DAYS,
  LEAGUE_AMBIENCES,
  League,
  MAXIMUM_LEAGUE_MEMBERS,
  MAXIMUM_LEAGUE_NAME_LENGTH,
  type LeagueAmbience,
  type LeagueMember,
  type LeagueSnapshot,
} from './domain/entities/league.ts';
export {
  LeagueDay,
  type LeagueDayAnswer,
  type LeagueDayDilemma,
  type LeagueDaySnapshot,
  type LeagueDayTally,
} from './domain/entities/league-day.ts';
export { addDays, dayOf, isTimeZone, startOfDay, weekOf } from './domain/services/calendar.ts';
export { AdultsOnlyLeagueError } from './domain/errors/adults-only-league.error.ts';
export { AlreadyAnsweredTheDayError } from './domain/errors/already-answered-the-day.error.ts';
export { AlreadyInTheLeagueError } from './domain/errors/already-in-the-league.error.ts';
export { CannotTakeOutTheFounderError } from './domain/errors/cannot-take-out-the-founder.error.ts';
export { InvalidLeagueNameError } from './domain/errors/invalid-league-name.error.ts';
export { InvalidTimeZoneError } from './domain/errors/invalid-time-zone.error.ts';
export { LeagueDayClosedError } from './domain/errors/league-day-closed.error.ts';
export { LeagueFullError } from './domain/errors/league-full.error.ts';
export { LeagueNotFoundError } from './domain/errors/league-not-found.error.ts';
export { NicknameInTheLeagueError } from './domain/errors/nickname-in-the-league.error.ts';
export { NoDailyDilemmaTodayError } from './domain/errors/no-daily-dilemma-today.error.ts';
export { NotInTheLeagueError } from './domain/errors/not-in-the-league.error.ts';
export { LeagueDayNotRevealedError } from './domain/errors/league-day-not-revealed.error.ts';
export { LeagueDayNotAnsweredError } from './domain/errors/league-day-not-answered.error.ts';
export { NotTheFounderError } from './domain/errors/not-the-founder.error.ts';
export { PredictionsMissingError } from './domain/errors/predictions-missing.error.ts';
export { TakenOutOfTheLeagueError } from './domain/errors/taken-out-of-the-league.error.ts';
export type {
  DailyDilemmaReading,
  DailyDilemmas,
} from './application/ports/daily-dilemmas.port.ts';
export type { LeagueRepository } from './application/ports/league-repository.port.ts';
export type { LeagueDayRepository } from './application/ports/league-day-repository.port.ts';
export {
  FoundLeagueUseCase,
  type FoundLeagueInput,
} from './application/use-cases/found-league.use-case.ts';
export {
  JoinLeagueUseCase,
  type JoinLeagueInput,
} from './application/use-cases/join-league.use-case.ts';
export {
  GetLeagueUseCase,
  type LeagueDayRevealView,
  type LeagueTodayView,
  type LeagueView,
} from './application/use-cases/get-league.use-case.ts';
export {
  AnswerLeagueDayUseCase,
  type AnswerLeagueDayInput,
} from './application/use-cases/answer-league-day.use-case.ts';
export {
  PredictLeagueDayUseCase,
  type PredictLeagueDayInput,
} from './application/use-cases/predict-league-day.use-case.ts';
export { ChangeLeagueProfileUseCase } from './application/use-cases/change-league-profile.use-case.ts';
export type { ChangeLeagueProfileInput } from './application/use-cases/change-league-profile.use-case.ts';
export { RestInLeagueUseCase } from './application/use-cases/rest-in-league.use-case.ts';
export { LeaveLeagueUseCase } from './application/use-cases/leave-league.use-case.ts';
export { RecordLeagueReminderUseCase } from './application/use-cases/record-league-reminder.use-case.ts';
export { ReportLeagueDilemmaUseCase } from './application/use-cases/report-league-dilemma.use-case.ts';
export {
  LikeLeagueDilemmaUseCase,
  type LikeLeagueDilemmaInput,
} from './application/use-cases/like-league-dilemma.use-case.ts';
export {
  TakeOutOfLeagueUseCase,
  type ManageLeagueMemberInput,
} from './application/use-cases/take-out-of-league.use-case.ts';
export { BringBackToLeagueUseCase } from './application/use-cases/bring-back-to-league.use-case.ts';
export {
  ListYourLeaguesUseCase,
  type YourLeague,
} from './application/use-cases/list-your-leagues.use-case.ts';
export {
  LEAGUE_KEPT_WITHOUT_ANSWERS_DAYS,
  SweepLeaguesUseCase,
  type SweepLeaguesOutput,
} from './application/use-cases/sweep-leagues.use-case.ts';
export {
  GetLeaguePreviewUseCase,
  type LeaguePreview,
} from './application/use-cases/get-league-preview.use-case.ts';
export {
  ExportLeaguesUseCase,
  type LeaguesData,
} from './application/use-cases/export-leagues.use-case.ts';
export { MergeIdentityUseCase } from './application/use-cases/merge-identity.use-case.ts';
export type {
  HistoryDilemma,
  HistoryEntry,
  HistoryRankedPlayer,
} from './application/history-entry.ts';
export type { HistoryRepository } from './application/ports/history-repository.port.ts';
export { KeepHistoryUseCase } from './application/use-cases/keep-history.use-case.ts';
export { GetHistoryUseCase } from './application/use-cases/get-history.use-case.ts';
export { ForgottenPlayersUseCase } from './application/use-cases/forgotten-players.use-case.ts';
export type {
  CountedDilemma,
  PlayedVersion,
  DilemmaAnswers,
  DilemmaPlayCounts,
  DilemmaPlayQueries,
} from './application/ports/dilemma-play-queries.port.ts';
export {
  type CountDilemmaPlays,
  CountDilemmaPlaysUseCase,
} from './application/use-cases/count-dilemma-plays.use-case.ts';
export {
  type CountLikesAndAnswers,
  CountLikesAndAnswersUseCase,
  type LikesAndAnswers,
} from './application/use-cases/count-likes-and-answers.use-case.ts';
export {
  LikeFromCatalogUseCase,
  type LikeFromCatalogInput,
} from './application/use-cases/like-from-catalog.use-case.ts';
export { DilemmaNotLikeableError } from './domain/errors/dilemma-not-likeable.error.ts';
export {
  ReportFromCatalogUseCase,
  type ReportFromCatalogInput,
} from './application/use-cases/report-from-catalog.use-case.ts';
export {
  type EmptyRoundsWith,
  EmptyRoundsWithUseCase,
} from './application/use-cases/empty-rounds-with.use-case.ts';
export {
  type AnyDilemmaInPlay,
  AnyDilemmaInPlayUseCase,
} from './application/use-cases/any-dilemma-in-play.use-case.ts';
export type {
  AnswerOfPlayedGame,
  DilemmaOfPlayedGame,
  PlayedGame,
  PlayerOfPlayedGame,
} from './application/played-game.ts';
export type {
  PlayedLeagueDays,
  PlayedRooms,
  PlayedSentGames,
} from './application/ports/played-games.port.ts';
