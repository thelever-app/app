import { AvatarVO } from '@thelever-app/avatar';
import { AcceptanceLeagues, VISITOR, scheduledInTheCatalog } from './acceptance-leagues.ts';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import {
  EraseModerationDataUseCase,
  ExportModerationDataUseCase,
  MergeIdentityUseCase as MergeModerationUseCase,
  SendersWithEmailUseCase,
} from '@thelever-app/moderation';
import {
  AnswerDilemmaUseCase,
  AnswerRequestToComeBackUseCase,
  CancelRequestToComeBackUseCase,
  CheckRequestToComeBackUseCase,
  RequestToComeBackUseCase,
  DistributionPredictionVO,
  type PredictedShare,
  ChangeProfileUseCase,
  ChangeRoomSettingsUseCase,
  ChooseRoundDilemmaUseCase,
  ClearRoundDilemmaUseCase,
  ConnectionChangedEvent,
  ConnectPlayerUseCase,
  AMBIENCES,
  configurationOf,
  MAXIMUM_ROUNDS,
  MINIMUM_PLAYERS,
  SENT_GAME_DILEMMAS,
  Room,
  type RoomSettingsChanges,
  CreateRoomUseCase,
  MinorInRoomError,
  DeleteClosedRoomsUseCase,
  DisconnectPlayerUseCase,
  ExpelPlayerUseCase,
  GAP_MARKER,
  LeaveRoomUseCase,
  ReportDilemmaUseCase,
  ReportNicknameUseCase,
  WithdrawNicknameUseCase,
  FindNicknameOfReferenceUseCase,
  MoveOnUseCase,
  GetReadyToMoveOnUseCase,
  ReactUseCase,
  LikeDilemmaUseCase,
  UnlikeDilemmaUseCase,
  StartRematchUseCase,
  GoOnTomorrowUseCase,
  RestartGameUseCase,
  RevealEarlyUseCase,
  RunOutRoundUseCase,
  SkipDilemmaUseCase,
  DecisionPhaseOverError,
  PersonInTheGapVotesError,
  DilemmaSkippedError,
  VoteMissingError,
  type Seal,
  type SealProvider,
  type VotePrediction,
  GetGameStateUseCase,
  type GetGameStateOutput,
  GetRoomPreviewUseCase,
  GetRoomStateUseCase,
  JoinRoomUseCase,
  LobbyChangedEvent,
  NicknameAndAvatarTakenError,
  GameInProgressError,
  NotEnoughPlayersError,
  NotHostError,
  PlayerExpelledError,
  ProgressUpdatedEvent,
  RoomCodeNotFoundError,
  RoomClosedError,
  RoomFullError,
  AdultsOnlyRoomError,
  SearchDilemmasUseCase,
  StartGameUseCase,
  type GetRoomStateOutput,
  type LobbyRound,
  type RoundChange,
  DilemmaNotSuitableError,
  DuplicateDilemmaError,
  InvalidRoomSettingError,
  RandomRoundError,
  RoundOfAnotherPlayerError,
  NotChooserError,
  DilemmaAlreadyPlayedError,
  DilemmaNotFoundError as GameDilemmaNotFoundError,
  ChangeRoundsUseCase,
  RoundTakenError,
  EraseGameDataUseCase,
  ExportLikesUseCase,
  ForgetLikesUseCase,
  AdultsOnlySentGameError,
  AnswerSentDilemmaUseCase,
  ClaimNicknameUseCase,
  ListYourSentGamesUseCase,
  LetGoOfNicknameUseCase,
  SitOutUseCase,
  PlayAgainUseCase,
  CloseNowUseCase,
  ClosesTheSentGameError,
  DeleteSentGameUseCase,
  StopWaitingUseCase,
  WaitAgainUseCase,
  NotTheSenderError,
  CloseSentGamesUseCase,
  DEADLINES_IN_HOURS,
  DEFAULT_DEADLINE_HOURS,
  DuplicateNicknameError,
  GetSentGamePreviewUseCase,
  GetSentGameUseCase,
  LikeSentDilemmaUseCase,
  MemberClaimedError,
  RecordSentGameShareUseCase,
  SendGameUseCase,
  SentGameClosedError,
  SentGameNotFoundError,
  TooManyMembersError,
  type DeadlineHours,
  type DilemmaOrigin,
  type GetSentGameOutput,
  type ManageSentGameMemberInput,
  type SendGameInput,
  SentGame,
  SENT_GAME_PREDICTIONS,
  type SentGamePredictions,
  type SentGameSettingsInput,
  type AmbienceOrCustom,
  type Category,
  type DilemmaLanguage,
  type GameStage,
  ForgottenPlayersUseCase,
  GetHistoryUseCase,
  type HistoryEntry,
  KeepHistoryUseCase,
  MergeIdentityUseCase as MergeGameUseCase,
  CountDilemmaPlaysUseCase,
  CountLikesAndAnswersUseCase,
  LikeFromCatalogUseCase,
  ReportFromCatalogUseCase,
} from '@thelever-app/game';
import {
  InMemoryDilemmaCatalog,
  InMemoryDilemmaLikes,
  InMemoryDilemmaPlays,
  InMemoryGameRepository,
  ManualClock,
  InMemoryPlayerNotifier,
  InMemoryRoomRepository,
  SequentialIdGenerator,
  SequentialRandomness,
  InMemorySentGameRepository,
  InMemoryUsage,
  SequentialLinkIdGenerator,
  InMemoryHistoryRepository,
  type InMemoryDilemma,
} from '@thelever-app/game/in-memory';
import {
  InMemoryIssueRepository,
  InMemoryModerationNoticeRepository,
  InMemoryOutbox,
} from '@thelever-app/moderation/in-memory';
import {
  BLOCK_LABEL,
  issueThatBlocks,
  lastUndecidedOf,
  moderationInMemory,
  ModerationOfTheTestCatalog,
  TEAM_REASONS,
  UNBLOCK_LABEL,
} from './moderation-of-the-tests.ts';
import {
  AdultsOnlyDilemmaForAMinorError,
  AutomaticFilterUnavailableError,
  DailyLimitReachedError,
  DilemmaRejectedByFilterError,
  PublishingOnlyForAdultsError,
  GAP_MARKER as DILEMMA_GAP_MARKER,
  AlreadyVotedError,
  Dilemma,
  FindCandidatesUseCase,
  LikeableFromCatalogUseCase,
  DilemmaNotFoundError,
  DilemmaOnlyForAdultsError,
  GetDilemmaPreviewUseCase,
  type GetDilemmaPreviewOutput,
  GetDilemmasUseCase,
  GetPublicCatalogUseCase,
  GetWorldResultUseCase,
  type GetWorldResultOutput,
  ImportCatalogUseCase,
  PublishWorldResultsUseCase,
  SearchDilemmasUseCase as SearchCatalogUseCase,
  type VoteAloneOutput,
  VoteAloneUseCase,
  EraseDilemmasDataUseCase,
  ForgetDailyVotesOfUseCase,
  ExportDilemmasDataUseCase,
  ForgetWorldRankingOfUseCase,
  MergeIdentityUseCase as MergeDilemmasUseCase,
  WithdrawWorldNicknameUseCase,
  ExploreCatalogUseCase,
  GetCatalogDilemmaUseCase,
} from '@thelever-app/dilemmas';
import {
  EraseAnalyticsDataUseCase,
  ExportAnalyticsDataUseCase,
  RecordAnalyticsEventUseCase,
  visitOriginOf,
} from '@thelever-app/analytics';
import { InMemoryAnalyticsEventRepository } from '@thelever-app/analytics/in-memory';
import {
  CommentTooLongError as FeedbackCommentTooLongError,
  EraseFeedbackDataUseCase,
  ExportFeedbackDataUseCase,
  GiveFeedbackUseCase,
  InvalidRatingError,
  RatingMissingError,
  UnknownImprovementError,
} from '@thelever-app/feedback';
import { InMemoryFeedbackRepository } from '@thelever-app/feedback/in-memory';
import {
  AcceptDocumentUseCase,
  type Ages,
  type AnswerResearchQuestionInput,
  AnswerResearchQuestionUseCase,
  type ConsentCount,
  type ConsentMoment,
  CopyConsentUseCase,
  CopyResearchConsentUseCase,
  currentVersionOf,
  DATASET_CONSENT_VERSIONS,
  EraseConsentDataUseCase,
  ExportConsentDataUseCase,
  FindResearchIdUseCase,
  GetConsentUseCase,
  GetResearchConsentUseCase,
  type LegalDocumentVersion,
  LicenceNeedsResearchError,
  MergeIdentityUseCase as MergeConsentUseCase,
  ObjectsToAnalyticsUseCase,
  ObjectToAnalyticsUseCase,
  PUBLISHED_VERSIONS,
  type ResearchConsentView,
  ShowResearchReminderUseCase,
  TakeOutOfTheDatasetUseCase,
  UnderEighteenError,
  WithdrawDatasetConsentAgainUseCase,
  WithdrawGameConsentUseCase,
} from '@thelever-app/consent';
import {
  InMemoryAcceptanceRepository,
  InMemoryAnalyticsObjectionRepository,
  InMemoryConsentCounters,
  InMemoryResearchConsentRepository,
} from '@thelever-app/consent/in-memory';
import {
  CarryOutDataRequestUseCase,
  type DataRequestOutcome,
  DeclareAgeUseCase,
  DeletionsToEraseUseCase,
  ErasePersonalDataUseCase,
  ExportPersonalDataUseCase,
  FirstAccessPersonalData,
  GetFirstAccessUseCase,
  GetRequestCodeUseCase,
  LogDatasetConsentWithdrawalUseCase,
  LogGameConsentWithdrawalUseCase,
  MergeDeviceIntoAccountUseCase,
  MonthOfBirthNeededError,
  OpenAppUseCase,
  type PersonalDataStore,
  RequestDataDeletionUseCase,
  SignOutUseCase,
} from '@thelever-app/identity';
import {
  InMemoryAccountRepository,
  InMemoryDataDeletionRepository,
  InMemoryFirstAccessRepository,
} from '@thelever-app/identity/in-memory';
import { ObjectionsInConsent } from '@thelever-app/integrations/analytics';
import { ContributorsInConsentAndIdentity } from '@thelever-app/integrations/research';
import {
  ContributeGamesUseCase,
  ContributeVoteAloneUseCase,
  DeleteResearchRecordsUseCase,
  type ResearchEvent,
  type VoteAlone,
} from '@thelever-app/research';
import { InMemoryGateLog, InMemoryResearchRecords } from '@thelever-app/research/in-memory';
import {
  AgesInIdentity,
  AnalyticsEventsInAnalytics,
  DeletionLogInIdentity,
  GameDataInGame,
  ResearchDatasetInResearch,
} from '@thelever-app/integrations/consent';
import {
  AnalyticsUsage,
  PlayedLeagueDaysInResearch,
  PlayedRoomsInResearch,
  PlayedSentGamesInResearch,
} from '@thelever-app/integrations/game';
import {
  analyticsPersonalData,
  feedbackPersonalData,
  consentsToCopy,
  consentPersonalData,
  datasetConsentsOfIdentity,
  dilemmasPersonalData,
  followsTheAccount,
  GameDataOfIdentityInGame,
  gamePersonalData,
  historyPersonalData,
  IdentitiesOfEmailInModeration,
  moderationPersonalData,
} from '@thelever-app/integrations/identity';
import { FirstAccessGate, FirstAccessRequiredError } from '@thelever-app/integrations/first-access';
import {
  FirstAccessSealProvider,
  ModerationDilemmaReports,
  ModerationNicknameReports,
  PublishedDilemmasCatalog,
} from '@thelever-app/integrations/game';
import {
  GamePlayedDilemmas,
  ModerationWorldNicknameReports,
} from '@thelever-app/integrations/dilemmas';
import { RoomNicknamesForModeration } from '@thelever-app/integrations/moderation';
import { CatalogOfTheTests } from './catalog-of-the-tests.ts';
import {
  dilemmasForModeration,
  leaveExploration,
  myDilemmasInMemory,
  roomsForDilemmas,
  SCRIPT_OF_THE_TESTS,
  scriptedFilterOfTheTests,
  TRAIT_WORDS,
} from './acceptance-my-dilemmas.ts';
import assert from 'node:assert/strict';
import {
  buildSite,
  type BuiltSite,
  dilemmaPath,
  InMemorySiteFiles,
  LANGUAGES as SITE_LANGUAGES,
  type Page,
  publishedSite,
  publishSite,
  readable,
  respond,
} from '@thelever-app/site';
import {
  InMemoryBlockedCreators,
  InMemoryCatalogQueries,
  InMemoryCuratedCatalog,
  InMemoryDailyRequests,
  InMemoryDailySchedule,
  InMemoryDilemmaRepository,
  InMemoryWorldNicknameRepository,
  InMemoryWorldPointsRepository,
  InMemoryWorldResultRepository,
  LanguageTagTranslator,
  SequentialIdGenerator as SequentialDilemmaIds,
} from '@thelever-app/dilemmas/in-memory';
import {
  AMBIENCE_SETTINGS,
  ClientMessageDto,
  LanguageDto,
  PreviewDilemmaRequestDto,
  SaveDilemmaRequestDto,
  type TitleDto,
} from '@thelever-app/protocol';
import type {
  AnalyticsEventKind,
  AnswerStepsView,
  Ambience,
  AppEntrance,
  ConsentSummaryView,
  DatasetConsent,
  ResearchQuestionView,
  ResearchReminderView,
  ResearchRowView,
  AmbienceCardView,
  AmbienceOption,
  LobbyRoundView,
  PreviewNotesView,
  ClassificationPart,
  AnswerPlan,
  CardView,
  CatalogDilemmaView,
  CatalogEntry,
  CatalogFiltersView,
  CatalogOnScreen,
  CatalogRowView,
  CatalogSearch,
  HomeDilemmasView,
  MyDilemmaTabsView,
  MyDilemmasSearch,
  RoomOfTheFirstDilemmaView,
  MarkedDilemma,
  ContentChoices,
  OpenSettingsView,
  SwitchView,
  Declaration,
  DeviceOptions,
  CreditsView,
  DilemmaDraft,
  DilemmaNotReviewedView,
  DilemmaTrait,
  PublicChangesWarningView,
  PublishOutcome,
  PublishWarningView,
  DilemmaPreviewView,
  DilemmaTranslationView,
  MyDilemmaDetailView,
  MyDilemmaView,
  SaveDilemmaOutcome,
  StatementOfReasonsView,
  DonationLinks,
  FundingView,
  FirstAccessScreen,
  GameDriver,
  FeedbackOfferMoment,
  FeedbackView,
  GivenFeedbackView,
  SentFeedbackView,
  GameSettingsView,
  HistoryGameView,
  GameForTomorrowView,
  PlayerAtTheEndView,
  SentGameKept,
  SentGamesCounted,
  AppPlace,
  EmailUseView,
  SignInOutcomeView,
  SignInWaitView,
  InvitationMethod,
  JoinRefusal,
  LegalDocument,
  PlayerView,
  PublicPageView,
  LinkedDilemmaView,
  ReactionsView,
  RecordedAnswer,
  RankedView,
  RecordedLike,
  RecordedReaction,
  ReportReason,
  ReportedDilemma,
  ModerationIssueView,
  IllegalContentNoticeForm,
  ModerationNoticeView,
  EmailView,
  ResultsScreenView,
  RevealView,
  RoomChoices,
  RoomPreview,
  RoundSetting,
  RoundView,
  SettingsView,
  SupportInvitationView,
  SupportLineView,
  TitleView,
  VisitOriginView,
  WorldResultView,
  SendAmbienceOption,
  SendScreenView,
  SentDilemmaView,
  SentGameInvitationView,
  SentGameOnTheHome,
  SentGameRefusal,
  SentGameReminderView,
  SentGameSetup,
  SentMemberKept,
  SentMemberView,
  SentResultView,
  WayToPlay,
  WhenView,
} from './driver.ts';
import {
  CANDIDATES_PER_ROUND,
  catalogEntryOf,
  loadTestDilemmas,
  EXPLORATION_SLOTS,
  explorationSlotsFor,
  roundsForAGameOf,
  SPANISH_OPTION_TEXTS,
  GAP_DILEMMA_IDS,
  TEST_DILEMMAS,
  TWO_OPTION_DILEMMA_IDS,
} from './test-catalog.ts';

/** Why the automatic filter did not approve a dilemma, as its creator reads it. */
function statementOfTheFilter(
  reasons: readonly { readonly rule: string; readonly facts: string }[],
): StatementOfReasonsView | null {
  const [reason] = reasons;
  return reason
    ? { rule: reason.rule, facts: reason.facts, decidedBy: 'automatic', howToAppeal: true }
    : null;
}

/** A round that plays a dilemma of any content. */
const ANY_CONTENT = { age: 'any', compromising: 'any' } as const;

/** A day, to count what a player asked for yesterday. */
const DAY_MS = 24 * 60 * 60 * 1000;
/** An age that is 18 or older whatever the day of the year. */
const ADULT_AGE = 30;

/** The languages of the app, which every dilemma is translated into. */
const APP_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'];

/** Test data: the vote the driver casts when a step does not say which one; the first option. */
const VOTE = 'option-1';

/** The names of the titles of the game, as the screens and the scenarios write them. */
const TITLE_NAMES: Readonly<Record<TitleDto, string>> = {
  'almas-gemelas': 'Almas gemelas',
  'verso-suelto': 'Verso suelto',
  'la-voz-del-grupo': 'La voz del grupo',
  'iman-de-reacciones': 'Imán de reacciones',
  enigma: 'Enigma',
  'libro-abierto': 'Libro abierto',
  'el-mentalista': 'El Mentalista',
  'ojo-de-halcon': 'Ojo de halcón',
  'el-rayo': 'El Rayo',
};
/** Test data: the vote the driver changes to; the second option of every dilemma. */
const OTHER_VOTE = 'option-2';

/** Test data: what the creation screen gets when a step does not choose. */
const DEFAULT_CHOICES = {
  ambience: 'classic',
  deviceLanguage: 'es',
} as const;

/** Test data: where the public web is, for its canonical addresses and its sitemap. */
const SITE_ORIGIN = 'https://thelever.test';
/** Test data: the donation page the public web of the scenarios links to. */
const DONATION_URL = 'https://ko-fi.test/thelever';

/** What the document of a page says to a chat that shows its link, as the page writes it. */
function linkPreviewIn(document: string): PublicPageView['preview'] {
  const of = (property: string) => {
    const written = new RegExp(`<meta property="og:${property}" content="([^"]*)"`).exec(document);
    return (written?.[1] ?? '')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&');
  };
  return { title: of('title'), description: of('description'), image: of('image') };
}

/** What a visitor sees on a page of a dilemma, as the job generated it. */
function publicPageViewOf(page: Page, document: string): PublicPageView {
  const dilemma = page.dilemma!;
  const texts = SITE_LANGUAGES.get(page.language)!;
  const args = dilemma.arguments;
  return {
    language: LanguageDto.parse(page.language),
    preview: linkPreviewIn(document),
    text: readable(dilemma.text, texts),
    options: dilemma.options.map(({ text }) => readable(text, texts)),
    arguments: args
      ? dilemma.options.map(({ optionId }) => {
          const argued = args.options.find((option) => option.optionId === optionId)!;
          return { for: readable(argued.for, texts), against: readable(argued.against, texts) };
        })
      : [],
    otherLanguages: Object.keys(page.alternates)
      .filter((language) => language !== page.language)
      .map((language) => LanguageDto.parse(language)),
    indexable: page.indexable,
  };
}

/** The test data, as the catalog of Game keeps it: every dilemma with the same two options. */
const DILEMMAS: readonly InMemoryDilemma[] = TEST_DILEMMAS.map(
  ({
    dilemmaId,
    text,
    minimumAge,
    category,
    tags,
    status,
    options,
    language,
    translations,
    type,
    scale,
    fixedOrder,
    compromising,
  }) => ({
    dilemmaId,
    compromising,
    language,
    translations,
    text,
    options: options.map((option, index) => ({ optionId: `option-${index + 1}`, text: option })),
    minimumAge: minimumAge as 16 | 18,
    category,
    tags,
    status,
    type,
    scale,
    fixedOrder,
  }),
);

/** Test data: each player of a scenario uses the app with an identity of their own. */
function identityOf(player: string): string {
  return `identity-of-${player}`;
}

interface Avatar {
  readonly face: string;
  readonly hair: string;
  readonly color: string;
}

/**
 * The badges of an ambience, which follow its configuration: the fewest players, whether it is
 * anonymous and whether it is for adults.
 */
function badgesOf({
  variant,
  adultsOnly,
}: {
  variant: 'nominal' | 'anonymous';
  adultsOnly: boolean;
}) {
  return {
    minimumPlayers: MINIMUM_PLAYERS[variant],
    markedAnonymous: variant === 'anonymous',
    markedAdultsOnly: adultsOnly,
  };
}

function avatarText({ face, hair, color }: Avatar): string {
  return `${face}/${hair}/${color}`;
}

function avatarFrom(text: string): Avatar {
  const [face, hair, color] = text.split('/');
  if (!face || !hair || !color) throw new Error(`"${text}" is not an avatar`);
  return { face, hair, color };
}

/** The option of the dilemma with that text, in any case. */
function optionIdOf(dilemmaId: string, text: string): string {
  const option = DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.options.find(
    (candidate) => candidate.text.toLowerCase() === text.toLowerCase(),
  );
  if (!option) throw new Error(`Dilemma ${dilemmaId} has no option "${text}"`);
  return option.optionId;
}

/**
 * The text of the option as the game shows it to a player: a dilemma of the test data by its own
 * text, and one a player created as the game gives it.
 */
function optionTextIn(state: GetGameStateOutput, dilemmaId: string, optionId: string): string {
  if (DILEMMAS.some((dilemma) => dilemma.dilemmaId === dilemmaId)) {
    return optionTextOf(dilemmaId, optionId);
  }
  const option = state.dilemmas
    .find((dilemma) => dilemma.dilemmaId === dilemmaId)
    ?.options.find((candidate) => candidate.optionId === optionId);
  if (!option) throw new Error(`Dilemma ${dilemmaId} has no option ${optionId}`);
  return option.text;
}

/**
 * The option of the dilemma as the game gives it to a player with that text, or the first one: by
 * the test data for its dilemmas, and as the game shows it for one a player created.
 */
function voteIn(
  dilemma: {
    readonly dilemmaId: string;
    readonly options: readonly { readonly optionId: string; readonly text: string }[];
  },
  text?: string,
): string {
  if (DILEMMAS.some(({ dilemmaId }) => dilemmaId === dilemma.dilemmaId)) {
    return text ? optionIdOf(dilemma.dilemmaId, text) : VOTE;
  }
  const option = text
    ? dilemma.options.find((candidate) => candidate.text.toLowerCase() === text.toLowerCase())
    : dilemma.options[0];
  if (!option) throw new Error(`Dilemma ${dilemma.dilemmaId} has no option "${text}"`);
  return option.optionId;
}

function optionTextOf(dilemmaId: string, optionId: string): string {
  const option = DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.options.find(
    (candidate) => candidate.optionId === optionId,
  );
  if (!option) throw new Error(`Dilemma ${dilemmaId} has no option ${optionId}`);
  return option.text;
}

/**
 * A game of the history as the device shows it: whoever was forgotten, without a nickname. The
 * history keeps no host, nor anyone's vote but the player's.
 */
function historyGameViewOf(entry: HistoryEntry, forgotten: ReadonlySet<string>): HistoryGameView {
  return {
    day: entry.playedAt.toISOString().slice(0, 10),
    players: entry.playerCount,
    host: null,
    position: entry.position,
    ranking: entry.ranking.map(({ playerId, nickname, position }) => ({
      nickname: forgotten.has(playerId) ? null : nickname,
      position,
    })),
    dilemmas: entry.dilemmas.map(({ options, vote, split }) => ({
      options: options.map(({ text }) => text),
      vote: options.find(({ optionId }) => optionId === vote)?.text ?? null,
      split: split?.map(({ count }) => count),
      votesOf: [],
    })),
  };
}

function roundViewOf(round: LobbyRound): RoundView {
  if (round.origin === 'random') {
    return { origin: 'random', categories: round.categories, content: round.content };
  }
  return { origin: round.origin, putBy: round.putBy, dilemmaId: round.dilemma?.dilemmaId ?? null };
}

/** A round of the room as a player would set it again, with its id so it stays the same round. */
function roundChangeOf(round: LobbyRound): RoundChange {
  if (round.origin === 'random') {
    return {
      id: round.roundId,
      origin: 'random',
      categories: round.categories,
      content: round.content,
    };
  }
  return { id: round.roundId, origin: round.origin };
}

/** A round as the room takes it: the dilemma of a specific round is put apart. */
function roundChangeOfSetting(setting: RoundSetting, id?: number): RoundChange {
  const withId = id === undefined ? {} : { id };
  if (setting.origin === 'random') {
    return {
      ...withId,
      origin: 'random',
      categories: setting.categories,
      ...(setting.content && { content: setting.content }),
    };
  }
  return { ...withId, origin: setting.origin };
}

/** What the steps to send a game hold on a device, before sending and once sent. */
interface SendScreen {
  step: 'who' | 'ambience' | 'settings' | 'sent';
  nickname: string;
  avatar: Avatar;
  /** The nicknames of the others, in the order written. */
  members: readonly string[];
  ambience: Ambience | undefined;
  deadlineHours: DeadlineHours;
  /** Whether the sender made it anonymous in the settings. */
  anonymous: boolean;
  /** How many each member predicts, once the sender sets it; else as the settings come. */
  predictions: SentGamePredictions | undefined;
  /** The name the sender gave it, if any. */
  name: string | undefined;
  /** Whether it is another one to the same group, from the end of a sent game. */
  fromAnother: boolean;
  /** The dilemma of a result the steps came with, for the first round, and which result it is. */
  dilemma:
    | {
        readonly dilemmaId: string;
        readonly from: 'daily' | 'room' | 'sent-game' | 'catalog' | 'my-dilemmas';
      }
    | undefined;
  /** Whether the sender closes the share sheet on sending, which only the device knows. */
  closesTheShareSheet: boolean;
  /** The game sent from these steps, and whether its link was shared. */
  sent:
    | { readonly sentGameId: string; readonly deadlineAt: Date; readonly shared: boolean }
    | undefined;
}

/** What a game to send changes from what the steps hold, to ask the application about it. */
type SendChanges = Partial<
  Pick<
    SendScreen,
    'nickname' | 'members' | 'ambience' | 'deadlineHours' | 'anonymous' | 'predictions'
  >
> & { readonly settings?: SentGameSettingsInput };

/** What the screen of the link of a sent game holds on a device. */
interface SentGameScreen {
  readonly sentGameId: string;
  /** The position (from 0) of the answer the member is changing, while they change them. */
  changing: number | undefined;
  /** Whether someone else claimed the nickname the device chose at the same moment. */
  claimedMeanwhile: boolean;
  /** Whether the member's own answer closed the game. */
  closedIt: boolean;
  /** Whether the member shared a reminder to the group. */
  reminded: boolean;
}

/** The avatar the screens of the driver show first, before anyone changes it. */
const FIRST_AVATAR: Avatar = (() => {
  const [first] = AvatarVO.all();
  if (!first) throw new Error('There are no avatars');
  return { face: first.face, hair: first.hair, color: first.color };
})();

/** Test data: someone a player could send a game to. */
/**
 * Whether the sheet to send a dilemma to another group offers it: not one about someone of the
 * group, which a small group would not play.
 */
function withoutTheGap({
  text,
  options,
}: {
  readonly text: string;
  readonly options: readonly { readonly text: string }[];
}): boolean {
  return ![text, ...options.map((option) => option.text)].some((written) =>
    written.includes(GAP_MARKER),
  );
}

const SOMEONE_ELSE = 'Someone else';
/** Test data: another one. */
const SOMEONE_MORE = 'Someone more';

/** How many dilemmas the first page of the catalog brings, as the room server asks for them. */
const CATALOG_PAGE_SIZE = 20;
/** What each filter of the catalog asks the room server for. */
const AGE_OF_TONE = { classic: 'from-16', spicy: 'adults-only' } as const;
const COMPROMISING_OF_FILTER = { excluded: 'no', only: 'yes' } as const;

/** Where the detail of a dilemma of the catalog links to: the web form of illegal content. */
const ILLEGAL_CONTENT_FORM = '/denunciar';

/** Test data: the reaction each game of other players gives a dilemma, in turn. */
const PLAYED_REACTIONS = ['😂', '😮', '🤔'] as const;

/**
 * The ambience the steps to send a game come with from a dilemma, as the screen presets it: a
 * compromising one needs no filters, one for adults Spicy; any other, the sender chooses.
 */
function ambienceToSend({
  minimumAge,
  compromising,
}: {
  readonly minimumAge: number;
  readonly compromising: boolean;
}): Ambience | 'custom' {
  const adult = minimumAge === 18;
  if (compromising) return adult ? 'spicy-no-filter' : 'classic-no-filter';
  return adult ? 'spicy' : 'custom';
}

/** Test data: the id of a link that leads to no sent game. */
const UNKNOWN_SENT_GAME_ID = 'TestUnknownSentGame';

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/** The settings of a game to send as the sender may change them: those of Classic, 8 random rounds. */
const SETTINGS_TO_SEND: SentGameSettingsInput = {
  variant: 'nominal',
  adultsOnly: false,
  compromisingDilemmas: false,
  newDilemmas: true,
  rounds: Array.from({ length: SENT_GAME_DILEMMAS }, () => ({
    origin: 'random' as const,
    categories: null,
  })),
};

/** The steps to send a game as they open, with the nickname given. */
function newSendScreen(nickname: string): SendScreen {
  return {
    step: 'who',
    nickname,
    avatar: FIRST_AVATAR,
    members: [],
    ambience: undefined,
    deadlineHours: DEFAULT_DEADLINE_HOURS,
    anonymous: false,
    predictions: undefined,
    name: undefined,
    fromAnother: false,
    dilemma: undefined,
    closesTheShareSheet: false,
    sent: undefined,
  };
}

/**
 * The settings the steps send with the dilemma of a result: those of the ambience, as the screen
 * fills them in, with that dilemma as the first round.
 */
function settingsWithTheDilemma(ambience: Ambience, dilemmaId: string): SentGameSettingsInput {
  const { variant, adultsOnly, compromisingDilemmas, rounds } = AMBIENCE_SETTINGS[ambience];
  return {
    variant,
    adultsOnly,
    compromisingDilemmas,
    newDilemmas: true,
    rounds: [
      { origin: 'specific', dilemmaId },
      ...rounds
        .slice(1)
        .map(({ content }) => ({ origin: 'random' as const, categories: null, content })),
    ],
  };
}

/** How many each member predicts as the steps hold it: as the sender set it, or as they come. */
function predictionsOf(screen: SendScreen): SentGamePredictions {
  if (screen.predictions) return screen.predictions;
  const variant = screen.anonymous
    ? 'anonymous'
    : configurationOf(screen.ambience ?? DEFAULT_CHOICES.ambience).variant;
  return SentGame.defaultPredictions(variant, screen.members.length + 1);
}

/** A moment as a sent game says it from `now`, on the clock of the tests, which is in UTC. */
function whenAsSaid(at: Date, now: Date): WhenView {
  const days = Math.round(
    (Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()) -
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) /
      MS_PER_DAY,
  );
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return {
    day: days <= 0 ? 'today' : days === 1 ? 'tomorrow' : days <= 6 ? 'weekday' : 'date',
    time: `${twoDigits(at.getUTCHours())}:${twoDigits(at.getUTCMinutes())}`,
  };
}

/** What the link shows when the application refuses to show the sent game: nothing. */
function refusedOrThrow(error: unknown): undefined {
  if (error instanceof SentGameNotFoundError || error instanceof AdultsOnlySentGameError) {
    return undefined;
  }
  throw error;
}

/** One player of the scenario, as the driver knows them. */
/** A device a scenario of the first access brings in, and what its screen went through. */
interface AcceptanceDevice {
  readonly country: string;
  /** Whether the age screen asks for the month, for the year chosen or because the room server did. */
  monthAsked: boolean;
  /** Whether the cookie manager was answered. */
  cookiesAnswered: boolean;
  /** The link to a game of the group the app was last opened from, if it was from one. */
  entrance: AppEntrance | undefined;
  /** Whether its browser sends Global Privacy Control. */
  readonly globalPrivacyControl: boolean;
  /** How many times the app was opened on it, and in which of them the cookie manager was answered. */
  visits: number;
  cookiesAnsweredInVisit: number | undefined;
}

/** The version of the game consent a player gives in the first access today. */
const GAME_CONSENT_VERSION = String(currentVersionOf('game-consent', PUBLISHED_VERSIONS));

/** The seal of an adult who finished the first access, which every player has unless the scenario says. */
const ADULT_SEAL: Seal = {
  gameConsentVersion: GAME_CONSENT_VERSION,
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};

interface AcceptancePlayer {
  /** The identity the device uses now: its own, or that of the account it signed in to. */
  identity: string;
  /** The account the device is signed in to, by its email; none while it is anonymous. */
  email: string | undefined;
  /** The identity the device had before signing in to an account, once it did. */
  identityBeforeSigningIn: string | undefined;
  /** The games of its history the device keeps, each once, by the id of the game. */
  readonly history: Map<string, HistoryEntry>;
  playerId: string | undefined;
  /** The code typed on the join screen, before pressing the button to enter. */
  typedCode: string | undefined;
  /** The room this player opened and has not entered yet, or entered. */
  roomId: string | undefined;
  preview: RoomPreview | undefined;
  /** Who is inside the room this player opened, as the screen to join knows them. */
  previewPlayers: readonly { readonly nickname: string; readonly avatar: Avatar }[];
  /** The avatar the screen to create or join a room shows as theirs, before they enter. */
  avatar: Avatar | undefined;
  /** Whether they were asked to choose another avatar, since someone with their nickname has it. */
  askedForAnotherAvatar: boolean;
  refusal: JoinRefusal | undefined;
  /** Whether the device waits for the host to let them back in, after being expelled. */
  comingBack: boolean;
  /** The open connection of the player, as a socket of the room server would hold it. */
  connectionId: string | undefined;
  /** The state of the room on the device, and how many changes of the lobby it had been told of. */
  screen: { readonly state: GetRoomStateOutput; readonly notices: number } | undefined;
  /** The dilemmas the device keeps as played, which it sends on entering a room. */
  played: readonly string[];
  /** The room of their own the player leaves for the one they are entering, from its lobby. */
  leavingRoomId: string | undefined;
}

/**
 * Drives the application layer of the Game context with in-memory adapters.
 * No browser, no network, no database.
 *
 * It is the composition root of the scenario: it decides which adapter sits behind each port.
 * Cucumber builds a new World, and so a new driver, for every scenario, so nothing leaks between them.
 *
 * What a player sees on screen comes from what the application gives them: the code of the room
 * stands for the link and the QR built from it, and the state of the room for the lobby.
 */
/** Test data: how many dilemmas each game a step plays on a device has, to keep it short. */
const DILEMMAS_OF_A_GAME_PLAYED = 1;

/** What the room turns down when a player changes a round or puts its dilemma: the lobby offers none. */
const ROUND_REFUSALS = [
  RoundTakenError,
  RandomRoundError,
  RoundOfAnotherPlayerError,
  NotChooserError,
  DuplicateDilemmaError,
  DilemmaNotSuitableError,
  DilemmaAlreadyPlayedError,
  GameDilemmaNotFoundError,
  InvalidRoomSettingError,
] as const;

/** The rooms, with the failure a scenario asks for. */
class RoomsOfTheTests extends InMemoryRoomRepository {
  nextDeletionFails = false;

  override async delete(room: Room): Promise<boolean> {
    if (this.nextDeletionFails) {
      this.nextDeletionFails = false;
      throw new Error('The room could not be deleted');
    }
    return super.delete(room);
  }
}

export class AcceptanceDriver implements GameDriver {
  readonly #testCatalog = new InMemoryDilemmaCatalog(DILEMMAS);
  /** The Dilemmas context: the catalog the public web is built from and the dilemmas players create. */
  readonly #dilemmaRepository = new InMemoryDilemmaRepository();
  readonly #translator = new LanguageTagTranslator();
  readonly #dilemmaIds = new SequentialDilemmaIds('created');
  /**
   * What Game plays from: the dilemmas of the tests, and the private ones players create, which
   * Dilemmas keeps.
   */
  readonly #catalog = new CatalogOfTheTests(
    this.#testCatalog,
    new PublishedDilemmasCatalog(
      new GetDilemmasUseCase(this.#dilemmaRepository),
      new SearchCatalogUseCase(this.#dilemmaRepository),
      new FindCandidatesUseCase(this.#dilemmaRepository),
      new LikeableFromCatalogUseCase(this.#dilemmaRepository),
    ),
  );
  readonly #roomRepository = new RoomsOfTheTests();
  /** What the games of the rooms and the sent games played of each dilemma, which outlives them. */
  readonly #dilemmaPlays = new InMemoryDilemmaPlays();
  readonly #gameRepository = new InMemoryGameRepository(this.#dilemmaPlays);
  readonly #likes = new InMemoryDilemmaLikes();
  /** How Dilemmas reads what Game keeps of how its dilemmas were played and liked. */
  readonly #playedDilemmas = new GamePlayedDilemmas(
    new CountDilemmaPlaysUseCase(this.#dilemmaPlays),
    new CountLikesAndAnswersUseCase(this.#likes, this.#dilemmaPlays),
    new ExportLikesUseCase(this.#likes),
  );
  /** Kept with its concrete type to read what each player received. */
  readonly #notifier = new InMemoryPlayerNotifier();
  readonly #clock = new ManualClock();
  /**
   * The automatic filter of Moderation, as the test data scripts it: what it says of the dilemmas
   * whose text has each word of the scenarios, approved for everyone otherwise.
   */
  readonly #dilemmaFilter = scriptedFilterOfTheTests();
  /** The players the curation team blocked from creating dilemmas. */
  readonly #blockedCreators = new InMemoryBlockedCreators();
  /** Kept with its concrete type to read the comments Moderation keeps. */
  readonly #moderationIssues = new InMemoryIssueRepository();
  readonly #moderationOutbox = new InMemoryOutbox();
  #translationsInReview = 0;
  /** Moderation in memory, on the catalog of the tests, which Game plays from here. */
  readonly #moderationCatalog = new ModerationOfTheTestCatalog(
    this.#testCatalog,
    DILEMMAS,
    dilemmasForModeration({
      dilemmaRepository: this.#dilemmaRepository,
      blockedCreators: this.#blockedCreators,
      dilemmaFilter: this.#dilemmaFilter,
      translator: this.#translator,
      moderation: {
        issues: this.#moderationIssues,
        outbox: this.#moderationOutbox,
        idGenerator: { generate: () => `translation-in-review-${++this.#translationsInReview}` },
      },
      idGenerator: this.#dilemmaIds,
      clock: this.#clock,
      languages: APP_LANGUAGES,
      rooms: roomsForDilemmas({
        roomRepository: this.#roomRepository,
        gameRepository: this.#gameRepository,
        notifier: this.#notifier,
        clock: this.#clock,
      }),
    }),
  );
  readonly #sentGames = new InMemorySentGameRepository(this.#dilemmaPlays);
  /** The world ranking of the daily dilemma, which Moderation and the data of a player reach too. */
  readonly #worldPoints = new InMemoryWorldPointsRepository();
  readonly #worldNicknames = new InMemoryWorldNicknameRepository();
  readonly #moderation = moderationInMemory({
    storage: {
      issues: this.#moderationIssues,
      outbox: this.#moderationOutbox,
      notices: new InMemoryModerationNoticeRepository(),
    },
    dilemmas: this.#moderationCatalog,
    nicknames: new RoomNicknamesForModeration({
      findNicknameOfReference: new FindNicknameOfReferenceUseCase(this.#roomRepository),
      withdrawNickname: new WithdrawNicknameUseCase(
        this.#roomRepository,
        this.#sentGames,
        this.#notifier,
      ),
      withdrawWorldNickname: new WithdrawWorldNicknameUseCase(this.#worldNicknames),
    }),
    clock: this.#clock,
    accounts: { emailOf: async (identity) => this.#emailOf(identity) },
  });
  /** «Mis dilemas», wired as in the room server, on the filter and the translator of the tests. */
  /** What each player asked the automatic filter for each day, for the daily limit. */
  readonly #dailyRequests = new InMemoryDailyRequests();
  /** The world results, and what the visitor chose to vote alone, voted and saw of it. */
  readonly #worldResults = new InMemoryWorldResultRepository(
    async (id) => (await this.#dilemmaRepository.findById(id))?.version,
  );
  readonly #myDilemmas = myDilemmasInMemory({
    dilemmaRepository: this.#dilemmaRepository,
    roomRepository: this.#roomRepository,
    gameRepository: this.#gameRepository,
    dilemmaPlays: this.#dilemmaPlays,
    likes: this.#likes,
    worldResults: this.#worldResults,
    moderation: this.#moderation,
    notifier: this.#notifier,
    dilemmaFilter: this.#dilemmaFilter,
    translator: this.#translator,
    idGenerator: this.#dilemmaIds,
    clock: this.#clock,
    languages: APP_LANGUAGES,
    dailyRequests: this.#dailyRequests,
    blockedCreators: this.#blockedCreators,
  });
  /** What the form of a dilemma each player has open holds, with its preview. */
  readonly #dilemmaForms = new Map<
    string,
    {
      readonly text: string;
      readonly options: readonly { readonly id?: string; readonly text: string }[];
      /** The round of the lobby it is created from. */
      readonly round?: number;
      /** The dilemma of the player it changes. */
      readonly editing?: string;
      /** As the player wrote it, when the preview shows it with its spelling corrected. */
      readonly written?: {
        readonly text: string;
        readonly options: readonly { readonly id?: string; readonly text: string }[];
      };
    }
  >();
  /** How many dilemmas the players wrote, so each one is new. */
  #writtenDilemmas = 0;
  /** How many players the scenario brought in only to like a dilemma. */
  #likers = 0;
  /** The round each player was told another player has just put the dilemma of. */
  readonly #roundTakenTold = new Map<string, number>();
  /** Who was told the team will review what they reported. */
  readonly #toldOfReview = new Set<string>();
  /** The dilemma whose form to create a room each player has open, from the catalog or their dilemmas. */
  readonly #firstDilemmaToPlay = new Map<
    string,
    {
      readonly dilemmaId: string;
      readonly language: string;
      readonly minimumAge: number;
      readonly compromising: boolean;
    }
  >();
  /** How many games of other players the scenario made up. */
  #gamesOfOthers = 0;
  readonly #exploreCatalog = new ExploreCatalogUseCase(
    new InMemoryCatalogQueries(this.#dilemmaRepository, this.#playedDilemmas),
    this.#dilemmaRepository,
    this.#playedDilemmas,
  );
  #noticeAcknowledged = false;
  /** The first access of each identity and the documents it accepted, in Identity and Consent. */
  readonly #firstAccesses = new InMemoryFirstAccessRepository();
  readonly #acceptances = new InMemoryAcceptanceRepository();
  readonly #researchConsents = new InMemoryResearchConsentRepository();
  /** What has been published of the legal documents: a scenario may publish a new version. */
  readonly #published: LegalDocumentVersion[] = [...PUBLISHED_VERSIONS];
  readonly #getFirstAccess = new GetFirstAccessUseCase(this.#firstAccesses, this.#clock);
  readonly #getConsent = new GetConsentUseCase(this.#acceptances, this.#published);
  readonly #getResearchConsent = new GetResearchConsentUseCase(
    this.#researchConsents,
    DATASET_CONSENT_VERSIONS,
  );
  readonly #firstAccessGate = new FirstAccessGate(
    this.#getFirstAccess,
    this.#getConsent,
    this.#getResearchConsent,
  );
  /** The age a scenario gives a player whose device it does not bring in: the others are adults. */
  readonly #declaredAges = new Map<string, number>();
  /**
   * Whether each identity is under 18: by the age the scenario gave it; by its first access, for a
   * device the scenario brought in; and an adult otherwise, as every player is unless it says so.
   */
  readonly #ages: Ages = {
    isUnderEighteen: async (identity) => {
      const declared = this.#declaredAges.get(identity);
      if (declared !== undefined) return declared < 18;
      if (!this.#broughtIn(identity)) return false;
      return new AgesInIdentity(this.#getFirstAccess).isUnderEighteen(identity);
    },
  };
  /** Who objects to product analytics, in Consent, and the analytics events, in Analytics. */
  readonly #analyticsObjections = new InMemoryAnalyticsObjectionRepository();
  /** What the answers to the research question count, with nothing of who gave them. */
  readonly #consentCounters = new InMemoryConsentCounters();
  readonly #researchIdsOfTheTests = { next: () => randomUUID() };
  /** The research dataset and the log of its gate, in Research. */
  readonly #researchRecords = new InMemoryResearchRecords();
  readonly #gateLog = new InMemoryGateLog();
  readonly #contributors = new ContributorsInConsentAndIdentity(
    new FindResearchIdUseCase(this.#researchConsents),
    { execute: async (identity) => !(await this.#ages.isUnderEighteen(identity)) },
  );
  readonly #contributeGames = new ContributeGamesUseCase(
    this.#contributors,
    this.#researchRecords,
    this.#gateLog,
    { next: () => randomUUID() },
    this.#clock,
  );
  readonly #contributeVoteAlone = new ContributeVoteAloneUseCase(
    this.#contributors,
    this.#researchRecords,
    this.#gateLog,
    this.#clock,
  );
  readonly #takeOutOfTheDataset = new TakeOutOfTheDatasetUseCase(
    this.#researchConsents,
    new ResearchDatasetInResearch(new DeleteResearchRecordsUseCase(this.#researchRecords)),
  );
  readonly #dataDeletions = new InMemoryDataDeletionRepository();
  readonly #dataDeletionIdGenerator = {
    generate: () => `TestDataDeletion${++this.#dataDeletionIds}`,
  };
  /** Where the withdrawals are kept, to do them again after a restore. */
  readonly #deletionLog = new DeletionLogInIdentity(
    new LogGameConsentWithdrawalUseCase(
      this.#dataDeletions,
      this.#dataDeletionIdGenerator,
      this.#clock,
    ),
    new LogDatasetConsentWithdrawalUseCase(
      this.#dataDeletions,
      this.#dataDeletionIdGenerator,
      this.#clock,
    ),
  );
  readonly #answerResearchQuestion = new AnswerResearchQuestionUseCase(
    this.#researchConsents,
    DATASET_CONSENT_VERSIONS,
    this.#researchIdsOfTheTests,
    this.#ages,
    this.#analyticsObjections,
    this.#consentCounters,
    this.#clock,
    this.#deletionLog,
  );
  readonly #showResearchReminder = new ShowResearchReminderUseCase(
    this.#researchConsents,
    this.#clock,
  );
  /** The research question each player opened from its reminder or from the settings. */
  readonly #researchQuestionOpen = new Map<
    string,
    Extract<ConsentMoment, 'reminder' | 'settings'>
  >();
  /** Who has the reminder of the research consent on the end of the game they see. */
  readonly #researchReminderShown = new Set<string>();
  readonly #objectsToAnalytics = new ObjectsToAnalyticsUseCase(this.#analyticsObjections);
  readonly #analyticsEvents = new InMemoryAnalyticsEventRepository();
  #analyticsEventIds = 0;
  readonly #recordAnalyticsEvent = new RecordAnalyticsEventUseCase(
    this.#analyticsEvents,
    new ObjectionsInConsent(this.#objectsToAnalytics),
    { generate: () => `TestAnalyticsEvent${++this.#analyticsEventIds}` },
    this.#clock,
  );
  /** What the players tell the team, in Feedback. */
  readonly #feedback = new InMemoryFeedbackRepository();
  #feedbackIds = 0;
  readonly #giveFeedback = new GiveFeedbackUseCase(
    this.#feedback,
    { generate: () => `TestFeedback${++this.#feedbackIds}` },
    this.#clock,
  );
  /** Where the device of each player last asked them for feedback. */
  readonly #askedForFeedbackAt = new Map<string, FeedbackOfferMoment>();
  /** The deletion log, in Identity. */
  readonly #accounts = new InMemoryAccountRepository();
  /** The history kept in the accounts, in Game. */
  readonly #history = new InMemoryHistoryRepository();
  /** The accounts of the authentication provider: the identity each email signs in as. */
  readonly #emails = new Map<string, string>();
  /** The identities the authentication provider deleted. */
  readonly #deletedIdentities = new Set<string>();
  /** The users of the authentication provider, which the merge and the deletion delete. */
  readonly #authenticationUsers: PersonalDataStore = {
    section: 'identity',
    export: async () => undefined,
    erase: async (identity) => {
      this.#deletedIdentities.add(identity);
    },
  };
  /** How many new identities the devices took, so each one is new. */
  #newIdentities = 0;
  /** How many others the games a step plays on a device brought in. */
  #guests = 0;
  #dataDeletionIds = 0;
  /** What the last request by email came to. */
  #dataRequestOutcome: DataRequestOutcome | undefined;
  /** What Game records of its use, as analytics events. */
  readonly #usage = new AnalyticsUsage(this.#recordAnalyticsEvent, (sentGameId) =>
    createHash('sha256').update(sentGameId).digest('base64url'),
  );
  readonly #firstAccessSeals = new FirstAccessSealProvider(
    this.#getFirstAccess,
    this.#getConsent,
    this.#objectsToAnalytics,
    this.#getResearchConsent,
  );
  /** The devices a scenario of the first access brings in, by their user: the others finished it. */
  readonly #devices = new Map<string, AcceptanceDevice>();
  /**
   * The seal of each player: what a scenario declared for them; through their first access, for a
   * device the scenario brought in; and for everyone else, the one of an adult who finished it.
   */
  readonly #sealProvider: SealProvider = {
    sealFor: async (identity) =>
      this.#seals.get(identity) ??
      (this.#broughtIn(identity) ? this.#firstAccessSeals.sealFor(identity) : ADULT_SEAL),
  };
  /** What each identity declared and consented to, which the seal provider hands out. */
  readonly #seals = new Map<string, Seal>();
  /** The player of the visitor in the room they created from a public page. */
  #visitorHostId: string | undefined;
  /** Whether each player turned on the nicknames of the others on the card they have open. */
  readonly #namesOnTheCard = new Set<string>();
  /** The Dilemmas context, for what the curation team does: Game reads its own test catalog. */
  readonly #curatedCatalog = new InMemoryCuratedCatalog();
  /** The languages of the app, which the catalog is translated into. */
  readonly #importCatalog = new ImportCatalogUseCase(
    this.#curatedCatalog,
    new LanguageTagTranslator(),
    this.#dilemmaRepository,
    new InMemoryDailySchedule(),
    new SequentialDilemmaIds('public'),
    ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'],
  );
  /** The language of the device of each player who does not use the app in Spanish. */
  readonly #languages = new Map<string, string>();
  /** Where the device of each player is in the results of each game, as the web keeps it. */
  readonly #resultsShown = new Map<string, { readonly index: number; readonly open: boolean }>();
  /** The public web: the number of the catalog of each dilemma by its name, and what was generated. */
  readonly #publicNumbers = new Map<string, number>();
  readonly #siteFiles = new InMemorySiteFiles();
  #site: BuiltSite | undefined;
  /** What the screen to play a dilemma with the group shows of the one the visitor chose. */
  #dilemmaToPlay: GetDilemmaPreviewOutput | undefined;
  /** The language the link from the public web opens the app in. */
  #appLanguage: DilemmaLanguage | undefined;
  #dilemmaToVote: GetDilemmaPreviewOutput | undefined;
  /** Whether the app the visitor opened by a link said the dilemma to vote is not available. */
  #dilemmaToVoteUnavailable = false;
  /** Where the public web sent the visitor who opened the link of a dilemma. */
  #visitorAt: string | undefined;
  /** Whether whoever opened the link to play a dilemma was told it is only for adults. */
  #toldOnlyForAdults = false;
  #visitorVote: string | undefined;
  #worldResultSeen: GetWorldResultOutput | undefined;
  #visitorRoomId: string | undefined;
  /** What the steps to send and the link of each device hold. */
  readonly #sendScreens = new Map<string, SendScreen>();
  readonly #sentGameScreens = new Map<string, SentGameScreen>();
  /** The sent game of the scenario, and the last one any device sent. */
  #sentGameId: string | undefined;
  #lastSentGameId: string | undefined;
  /** The dilemmas each sent game played, to look for what is kept of them once it is deleted. */
  readonly #sentGameDilemmas = new Map<string, readonly string[]>();
  #sentGameCommands: Promise<unknown> = Promise.resolve();
  readonly #sendGame = new SendGameUseCase(
    {
      repository: this.#sentGames,
      dilemmaCatalog: this.#catalog,
      sealProvider: this.#sealProvider,
      idGenerator: new SequentialIdGenerator(),
      linkIdGenerator: new SequentialLinkIdGenerator(),
      randomness: new SequentialRandomness(),
      clock: this.#clock,
      usage: this.#usage,
    },
    EXPLORATION_SLOTS,
    CANDIDATES_PER_ROUND,
  );
  readonly #getSentGame = new GetSentGameUseCase({
    repository: this.#sentGames,
    dilemmaCatalog: this.#catalog,
    likes: this.#likes,
    sealProvider: this.#sealProvider,
    clock: this.#clock,
  });
  readonly #getSentGamePreview = new GetSentGamePreviewUseCase(this.#sentGames, this.#clock);
  readonly #listYourSentGames = new ListYourSentGamesUseCase(this.#sentGames, this.#clock);
  readonly #letGoOfNickname = new LetGoOfNicknameUseCase(this.#sentGames, this.#clock);
  readonly #sitOut = new SitOutUseCase(this.#sentGames, this.#clock, this.#usage);
  readonly #playAgain = new PlayAgainUseCase(this.#sentGames, this.#clock);
  readonly #stopWaiting = new StopWaitingUseCase(this.#sentGames, this.#clock, this.#usage);
  readonly #waitAgain = new WaitAgainUseCase(this.#sentGames, this.#clock);
  readonly #deleteSentGame = new DeleteSentGameUseCase(this.#sentGames, this.#clock);
  readonly #closeNow = new CloseNowUseCase(this.#sentGames, this.#clock, this.#usage);
  readonly #claimNickname = new ClaimNicknameUseCase(
    this.#sentGames,
    this.#sealProvider,
    this.#usage,
  );
  readonly #answerSentDilemma = new AnswerSentDilemmaUseCase(
    this.#sentGames,
    this.#sealProvider,
    this.#clock,
    this.#usage,
  );
  readonly #likeSentDilemma = new LikeSentDilemmaUseCase(
    this.#sentGames,
    this.#likes,
    this.#sealProvider,
    this.#clock,
  );
  readonly #recordSentGameShare = new RecordSentGameShareUseCase(this.#sentGames, this.#usage);
  readonly #closeSentGames = new CloseSentGamesUseCase(
    this.#sentGames,
    this.#clock,
    this.#usage,
    new PlayedSentGamesInResearch(this.#contributeGames),
  );

  readonly #createRoom: CreateRoomUseCase;
  readonly #getRoomPreview: GetRoomPreviewUseCase;
  readonly #joinRoom: JoinRoomUseCase;
  readonly #getRoomState: GetRoomStateUseCase;
  readonly #changeProfile: ChangeProfileUseCase;
  readonly #changeRoomSettings: ChangeRoomSettingsUseCase;
  readonly #changeRoomRounds: ChangeRoundsUseCase;
  readonly #chooseRoundDilemma: ChooseRoundDilemmaUseCase;
  readonly #clearRoundDilemma: ClearRoundDilemmaUseCase;
  readonly #searchDilemmas: SearchDilemmasUseCase;
  readonly #expelPlayer: ExpelPlayerUseCase;
  readonly #requestToComeBack: RequestToComeBackUseCase;
  readonly #checkRequestToComeBack: CheckRequestToComeBackUseCase;
  readonly #cancelRequestToComeBack: CancelRequestToComeBackUseCase;
  readonly #answerRequestToComeBack: AnswerRequestToComeBackUseCase;
  readonly #startGame: StartGameUseCase;
  readonly #answerDilemma: AnswerDilemmaUseCase;
  readonly #getGameState: GetGameStateUseCase;
  readonly #connectPlayer: ConnectPlayerUseCase;
  readonly #disconnectPlayer: DisconnectPlayerUseCase;
  readonly #revealEarly: RevealEarlyUseCase;
  readonly #runOutRound: RunOutRoundUseCase;
  readonly #moveOn: MoveOnUseCase;
  readonly #getReadyToMoveOn: GetReadyToMoveOnUseCase;
  readonly #react: ReactUseCase;
  readonly #likeDilemma: LikeDilemmaUseCase;
  readonly #unlikeDilemma: UnlikeDilemmaUseCase;
  readonly #startRematch: StartRematchUseCase;
  readonly #goOnTomorrow: GoOnTomorrowUseCase;
  readonly #restartGame: RestartGameUseCase;
  readonly #leaveRoom: LeaveRoomUseCase;
  readonly #reportDilemma: ReportDilemmaUseCase;
  readonly #reportNickname: ReportNicknameUseCase;
  readonly #skipDilemma: SkipDilemmaUseCase;
  readonly #deleteClosedRooms: DeleteClosedRoomsUseCase;
  /** What each player is answering of the dilemma they are on, as the screen holds it. */
  readonly #drafts = new Map<
    string,
    {
      readonly dilemmaId: string;
      vote: string | null;
      votePredictions: VotePrediction[];
      distributionPrediction?: PredictedShare[];
      ready?: boolean;
    }
  >();

  /** In the order the scenario introduced them. */
  readonly #players = new Map<string, AcceptancePlayer>();
  /** The votes each player cast, in order, to look for them where they must not be. */
  readonly #votes = new Map<string, { readonly dilemmaId: string; readonly vote: string }[]>();
  #roomId: string | undefined;
  #gameId: string | undefined;
  #host: string | undefined;
  /** The players the driver brought in to have enough to start. */
  #fillers = 0;

  constructor() {
    const idGenerator = new SequentialIdGenerator();
    const randomness = new SequentialRandomness();
    const rooms = this.#roomRepository;
    const notifier = this.#notifier;
    const catalog = this.#catalog;
    const games = this.#gameRepository;
    const clock = this.#clock;

    this.#createRoom = new CreateRoomUseCase(
      rooms,
      catalog,
      idGenerator,
      randomness,
      clock,
      this.#sealProvider,
      this.#usage,
    );
    this.#getRoomPreview = new GetRoomPreviewUseCase(rooms, randomness, clock);
    this.#joinRoom = new JoinRoomUseCase(
      {
        sealProvider: this.#sealProvider,
        roomRepository: rooms,
        gameRepository: games,
        notifier,
        idGenerator,
        randomness,
        clock,
      },
      this.#usage,
    );
    this.#getRoomState = new GetRoomStateUseCase(rooms, catalog);
    this.#changeProfile = new ChangeProfileUseCase(rooms, notifier);
    this.#changeRoomSettings = new ChangeRoomSettingsUseCase(rooms, notifier);
    this.#changeRoomRounds = new ChangeRoundsUseCase(rooms, notifier);
    this.#chooseRoundDilemma = new ChooseRoundDilemmaUseCase(rooms, catalog, notifier);
    this.#clearRoundDilemma = new ClearRoundDilemmaUseCase(rooms, notifier);
    this.#searchDilemmas = new SearchDilemmasUseCase(rooms, catalog);
    this.#expelPlayer = new ExpelPlayerUseCase(rooms, notifier, this.#history);
    this.#requestToComeBack = new RequestToComeBackUseCase(rooms, notifier, clock);
    this.#checkRequestToComeBack = new CheckRequestToComeBackUseCase(rooms, games, clock);
    this.#cancelRequestToComeBack = new CancelRequestToComeBackUseCase(rooms, notifier);
    this.#answerRequestToComeBack = new AnswerRequestToComeBackUseCase({
      roomRepository: rooms,
      gameRepository: games,
      notifier,
      idGenerator,
      randomness,
      clock,
      sealProvider: this.#sealProvider,
    });
    this.#startGame = new StartGameUseCase(
      {
        roomRepository: rooms,
        gameRepository: this.#gameRepository,
        dilemmaCatalog: catalog,
        notifier,
        idGenerator,
        randomness,
        clock,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
      this.#usage,
    );
    this.#answerDilemma = new AnswerDilemmaUseCase({
      roomRepository: rooms,
      gameRepository: games,
      notifier,
      sealProvider: this.#sealProvider,
      dilemmaCatalog: this.#catalog,
      clock,
    });
    this.#getGameState = new GetGameStateUseCase(
      rooms,
      this.#gameRepository,
      catalog,
      this.#likes,
      this.#sentGames,
    );
    this.#goOnTomorrow = new GoOnTomorrowUseCase(
      {
        roomRepository: rooms,
        gameRepository: games,
        sentGameRepository: this.#sentGames,
        dilemmaCatalog: catalog,
        notifier,
        idGenerator: new SequentialIdGenerator(),
        linkIdGenerator: new SequentialLinkIdGenerator(),
        randomness,
        clock,
        usage: this.#usage,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
    );
    this.#react = new ReactUseCase({
      roomRepository: rooms,
      gameRepository: games,
      sealProvider: this.#sealProvider,
      notifier,
    });
    this.#likeDilemma = new LikeDilemmaUseCase({
      roomRepository: rooms,
      gameRepository: games,
      likes: this.#likes,
      sealProvider: this.#sealProvider,
      notifier,
      clock,
    });
    this.#unlikeDilemma = new UnlikeDilemmaUseCase({
      roomRepository: rooms,
      gameRepository: games,
      likes: this.#likes,
      notifier,
    });
    this.#startRematch = new StartRematchUseCase(rooms, games, notifier, this.#history);
    this.#restartGame = new RestartGameUseCase(rooms, games, notifier, clock);
    this.#connectPlayer = new ConnectPlayerUseCase(rooms, notifier, idGenerator, clock);
    this.#disconnectPlayer = new DisconnectPlayerUseCase(
      rooms,
      games,
      notifier,
      clock,
      this.#usage,
      randomness,
    );
    this.#revealEarly = new RevealEarlyUseCase(rooms, games, notifier, clock);
    this.#runOutRound = new RunOutRoundUseCase(rooms, games, notifier, clock);
    this.#moveOn = new MoveOnUseCase(rooms, games, notifier, clock, this.#usage, randomness);
    this.#getReadyToMoveOn = new GetReadyToMoveOnUseCase(
      rooms,
      games,
      notifier,
      clock,
      this.#usage,
      randomness,
    );
    this.#leaveRoom = new LeaveRoomUseCase(rooms, games, notifier, clock, this.#usage, randomness);
    this.#skipDilemma = new SkipDilemmaUseCase({
      roomRepository: rooms,
      gameRepository: games,
      notifier,
      clock,
    });
    this.#deleteClosedRooms = new DeleteClosedRoomsUseCase({
      roomRepository: rooms,
      gameRepository: games,
      likes: this.#likes,
      playedRooms: new PlayedRoomsInResearch(this.#contributeGames),
      clock,
      history: this.#history,
    });
    this.#reportDilemma = new ReportDilemmaUseCase({
      roomRepository: rooms,
      gameRepository: games,
      reports: new ModerationDilemmaReports(this.#moderation.receiveDilemmaReport),
      notifier,
      clock,
    });
    this.#reportNickname = new ReportNicknameUseCase({
      roomRepository: rooms,
      reports: new ModerationNicknameReports(this.#moderation.receiveNicknameReport),
      clock,
    });
  }

  async start(): Promise<void> {
    // Dilemmas keeps the dilemmas of the tests too, as the database of the room server does.
    await loadTestDilemmas(this.#dilemmaRepository);
  }

  async stop(): Promise<void> {
    // Nothing to release: everything lives in memory.
  }

  // Lobby

  /** The screen shows any avatar: nobody is in a room that does not exist yet. */
  async openRoomCreation(host: string): Promise<void> {
    const player = this.#introduce(host);
    player.avatar ??= AvatarVO.all()[0];
  }

  // The first access

  async newDevice(
    user: string,
    { country, globalPrivacyControl = false }: DeviceOptions,
  ): Promise<void> {
    this.#introduce(user);
    this.#devices.set(user, {
      country,
      monthAsked: false,
      cookiesAnswered: false,
      entrance: undefined,
      globalPrivacyControl,
      visits: 0,
      cookiesAnsweredInVisit: undefined,
    });
  }

  async openApp(user: string, from?: AppEntrance): Promise<void> {
    await this.#openApp(user, from, {});
  }

  /** As the room server does it: it opens the app, and records the first visit with its origin. */
  async #openApp(
    user: string,
    from: AppEntrance | undefined,
    origin: { readonly source?: string; readonly campaign?: string; readonly content?: string },
  ): Promise<void> {
    const { identity } = this.#playerCalled(user);
    const device = this.#deviceOf(user);
    device.entrance = from;
    device.visits += 1;
    this.#researchQuestionOpen.delete(user);
    await new OpenAppUseCase(this.#firstAccesses, this.#clock, {
      integer: (maxExclusive) => randomInt(maxExclusive),
    }).execute({
      identity,
      country: device.country,
    });
    await this.#recordAnalyticsEvent.execute({
      identity,
      fact: { kind: 'first-visit', origin: visitOriginOf(origin) },
    });
  }

  async declareAge(user: string, age: number): Promise<void> {
    // Born in December of the year before they turned it, so they are that age whatever the day.
    const year = this.#clock.now().getUTCFullYear() - age - 1;
    if (!(await this.#declareBirth(user, year))) await this.#declareBirth(user, year, 12);
  }

  async chooseBirthYear(user: string, year: number): Promise<void> {
    const { identity } = this.#playerCalled(user);
    const status = await this.#firstAccessGate.statusOf(identity);
    // The screen asks for the month as soon as the year is one the room server asks it for.
    this.#deviceOf(user).monthAsked = status !== undefined && year >= status.monthOfBirthAskedFrom;
  }

  async acceptTerms(user: string): Promise<void> {
    await this.#accept(user, 'terms-of-use');
  }

  async declineTerms(): Promise<void> {
    // Not accepting is leaving them as they are: the room server keeps nothing.
  }

  async giveGameConsent(user: string): Promise<void> {
    await this.#accept(user, 'game-consent');
  }

  async answerCookieConsent(user: string): Promise<void> {
    const device = this.#deviceOf(user);
    device.cookiesAnswered = true;
    device.cookiesAnsweredInVisit = device.visits;
  }

  async firstAccessScreenOf(user: string): Promise<FirstAccessScreen> {
    const { identity } = this.#playerCalled(user);
    const device = this.#deviceOf(user);
    const status = await this.#firstAccessGate.statusOf(identity);
    switch (status?.step ?? 'age') {
      case 'blocked-country':
      case 'under-minimum-age':
        return status!.step as FirstAccessScreen;
      case 'age':
        return device.monthAsked ? 'month' : 'age';
      case 'documents':
        if (status!.pending[0] === 'game-consent') return 'game-consent';
        return status!.changed.includes('terms-of-use') ? 'new-terms' : 'terms';
      case 'done':
        if (!device.cookiesAnswered) return 'cookies';
        // A link to a game of the group leads to it: the research question waits for the home.
        if (device.entrance === 'invitation') return 'join';
        if (device.entrance) return device.entrance;
        return status!.research?.answered === false ? 'research' : 'home';
    }
  }

  async preselected(user: string, choice: 'year' | 'month' | 'game-consent'): Promise<boolean> {
    // The year and the month are what the person declares: nothing is chosen for them before.
    if (choice !== 'game-consent') return false;
    const status = await this.#firstAccessGate.statusOf(this.#playerCalled(user).identity);
    return status !== undefined && !status.pending.includes('game-consent');
  }

  async mentionsMinimumAge(user: string): Promise<boolean> {
    // What the screen of the age shows comes from where the first access is, which says no age.
    const status = await this.#firstAccessGate.statusOf(this.#playerCalled(user).identity);
    return status !== undefined && JSON.stringify(status).match(/\b1[68]\b|minimum/i) !== null;
  }

  async legalTextsOfferedTo(user: string): Promise<readonly ('terms' | 'privacy')[]> {
    // The full texts are pages of the public web: the terms while they are to accept, and the
    // privacy policy beside the game consent.
    const status = await this.#firstAccessGate.statusOf(this.#playerCalled(user).identity);
    return status?.pending.includes('terms-of-use') ? ['terms', 'privacy'] : ['privacy'];
  }

  async toldTheGameConsentChanged(user: string): Promise<boolean> {
    const status = await this.#firstAccessGate.statusOf(this.#playerCalled(user).identity);
    return status?.changed.includes('game-consent') === true;
  }

  async canUseTheApp(user: string): Promise<boolean> {
    try {
      await this.#firstAccessGate.ensureDone(this.#playerCalled(user).identity);
      return true;
    } catch (error) {
      if (error instanceof FirstAccessRequiredError) return false;
      throw error;
    }
  }

  async acceptedVersionOf(user: string, document: LegalDocument): Promise<number | undefined> {
    const accepted = await this.#acceptances.findByIdentity(this.#playerCalled(user).identity);
    return accepted.versionOf(document);
  }

  async currentVersionOf(document: LegalDocument): Promise<number> {
    return currentVersionOf(document, this.#published);
  }

  async finishFirstAccess(user: string): Promise<void> {
    await this.finishFirstAccessBeforeTheResearchQuestion(user);
    await this.answerResearchQuestion(user, []);
    await this.#showResearchReminder.execute(this.#playerCalled(user).identity);
  }

  // The research question

  async finishFirstAccessBeforeTheResearchQuestion(user: string): Promise<void> {
    await this.newDevice(user, { country: 'ES' });
    await this.openApp(user);
    await this.declareAge(user, 30);
    await this.acceptTerms(user);
    await this.giveGameConsent(user);
    await this.answerCookieConsent(user);
  }

  async cameOfAgeAfterTheFirstAccess(user: string, age: number): Promise<void> {
    await this.newDevice(user, { country: 'ES' });
    await this.openApp(user);
    await this.declareAge(user, age);
    await this.acceptTerms(user);
    await this.giveGameConsent(user);
    await this.answerCookieConsent(user);
    // Born in December of the year before they turned that age: 18 at the latest a year and a day on.
    this.#clock.advance((18 - age) * 366 * DAY_MS);
  }

  async answerResearchQuestion(user: string, given: readonly DatasetConsent[]): Promise<void> {
    const moment = this.#researchQuestionOpen.get(user) ?? (await this.#momentOnTheHomeOf(user));
    await this.#answerResearchQuestion.execute(await this.#researchAnswerOf(user, given, moment));
    this.#researchQuestionOpen.delete(user);
  }

  async sendResearchAnswer(user: string, given: readonly DatasetConsent[]): Promise<void> {
    try {
      await this.#answerResearchQuestion.execute(
        await this.#researchAnswerOf(user, given, 'settings'),
      );
    } catch (error) {
      // The room server refuses it, and keeps nothing of it.
      if (error instanceof UnderEighteenError || error instanceof LicenceNeedsResearchError) return;
      throw error;
    }
  }

  async researchQuestionSeenBy(user: string): Promise<ResearchQuestionView | undefined> {
    const open =
      this.#researchQuestionOpen.has(user) ||
      (this.#devices.has(user) && (await this.firstAccessScreenOf(user)) === 'research');
    const view = await this.#researchConsentOf(user);
    if (!open || !view) return undefined;
    const ticked: DatasetConsent[] = [
      ...(view.researchVersion === undefined ? [] : (['research'] as const)),
      ...(view.commercialLicenceVersion === undefined ? [] : (['commercial-licence'] as const)),
    ];
    return {
      // The commercial licence consent shows only with the research consent ticked.
      offered: ticked.includes('research') ? ['research', 'commercial-licence'] : ['research'],
      ticked,
      unavailable: this.#devices.get(user)?.globalPrivacyControl ? ['commercial-licence'] : [],
      // Nothing of the app waits for the answer: the player creates and joins rooms without it.
      optional: !this.#devices.has(user) || (await this.canUseTheApp(user)),
    };
  }

  async tickOnTheResearchQuestion(): Promise<void> {
    throw new Error('Only the device has boxes to tick: the scenario must be @screen');
  }

  async allAConsentImpliesReadBy(): Promise<readonly string[]> {
    throw new Error('Only the device tells all a consent implies: the scenario must be @screen');
  }

  async datasetConsentsOf(
    user: string,
  ): Promise<Readonly<Partial<Record<DatasetConsent, number>>>> {
    const { researchVersion, commercialLicenceVersion } = await this.#getResearchConsent.execute(
      this.#playerCalled(user).identity,
    );
    return {
      ...(researchVersion !== undefined && { research: researchVersion }),
      ...(commercialLicenceVersion !== undefined && {
        'commercial-licence': commercialLicenceVersion,
      }),
    };
  }

  async currentDatasetConsentVersions(): Promise<Readonly<Record<DatasetConsent, number>>> {
    return DATASET_CONSENT_VERSIONS;
  }

  async researchIdOf(user: string): Promise<string | undefined> {
    const consent = await this.#researchConsents.findByIdentity(this.#playerCalled(user).identity);
    return consent.researchId;
  }

  async openResearchInTheSettings(user: string): Promise<void> {
    if (!(await this.#researchConsentOf(user))) {
      throw new Error(`The settings show no «Research» to ${user}, who is under 18`);
    }
    this.#researchQuestionOpen.set(user, 'settings');
  }

  async openResearchWhereTheGameConsentIsAsked(user: string): Promise<void> {
    if ((await this.firstAccessScreenOf(user)) !== 'game-consent') {
      throw new Error(`${user} is not asked for the game consent`);
    }
    if ((await this.datasetConsentsOf(user)).research === undefined) {
      throw new Error(`${user} has no research consent to withdraw`);
    }
    this.#researchQuestionOpen.set(user, 'settings');
  }

  async gaveDatasetConsents(user: string, given: readonly DatasetConsent[]): Promise<void> {
    this.#introduce(user);
    await this.#answerResearchQuestion.execute(
      await this.#researchAnswerOf(user, given, 'settings'),
    );
  }

  async adultNeverAskedTheResearchQuestion(user: string): Promise<void> {
    const { identity } = this.#playerCalled(user);
    this.#declaredAges.set(identity, ADULT_AGE);
    const view = await this.#getResearchConsent.execute(identity);
    if (view.answered || !view.reminderDue) {
      throw new Error(`${user} was already asked the research question, or reminded of it`);
    }
  }

  async alreadyRemindedOfTheResearchConsent(user: string): Promise<void> {
    await this.#showResearchReminder.execute(this.#playerCalled(user).identity);
  }

  async researchReminderSeenBy(user: string): Promise<ResearchReminderView | undefined> {
    const view = await this.#researchConsentOf(user);
    if (!view?.reminderDue || !(await this.endOfTheGameSeenBy(user))) return undefined;
    // The end of the game tells the room server as soon as it shows it, and keeps it on the screen.
    await this.#showResearchReminder.execute(this.#playerCalled(user).identity);
    this.#researchReminderShown.add(user);
    // The application knows no other notice: the device chooses among the ones it has.
    return { onlyNotice: true };
  }

  async openResearchReminder(user: string): Promise<void> {
    if (!this.#researchReminderShown.has(user)) {
      throw new Error(`The end of the game shows ${user} no reminder of the research consent`);
    }
    this.#researchQuestionOpen.set(user, 'reminder');
  }

  async closeResearchReminder(user: string): Promise<void> {
    await this.openResearchReminder(user);
    await this.answerResearchQuestion(user, []);
    this.#researchReminderShown.delete(user);
  }

  async researchRowSeenBy(): Promise<ResearchRowView | undefined> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async permissionsSeenBy(): Promise<
    readonly ('game-consent' | 'product-analytics' | DatasetConsent)[]
  > {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async consentSummaryShownTo(): Promise<ConsentSummaryView> {
    throw new Error('Only the device sums up the game consent: the scenario must be @screen');
  }

  async readAllOfTheGameConsent(): Promise<void> {
    throw new Error(
      'Only the device tells the points of the game consent: the scenario must be @screen',
    );
  }

  async tapTheGameConsentButton(): Promise<{
    readonly checkboxesInSight: boolean;
    readonly saysWhatIsMissing: boolean;
  }> {
    throw new Error('Only the device scrolls to the checkboxes: the scenario must be @screen');
  }

  /** What `user` answered to the research question, if they are an adult: nobody else is asked. */
  async #researchConsentOf(user: string): Promise<ResearchConsentView | undefined> {
    const { identity } = this.#playerCalled(user);
    if (await this.#ages.isUnderEighteen(identity)) return undefined;
    return this.#getResearchConsent.execute(identity);
  }

  /**
   * Where the research question of the home counts its answer: in the first access, when it
   * follows it in the same visit, and when opening the app otherwise.
   */
  async #momentOnTheHomeOf(user: string): Promise<ConsentMoment> {
    if ((await this.firstAccessScreenOf(user)) !== 'research') {
      throw new Error(`${user} has no research question open`);
    }
    const device = this.#deviceOf(user);
    return device.cookiesAnsweredInVisit === device.visits ? 'first-access' : 'app-open';
  }

  /** The answer the screen of `user` sends: in Spanish, with what stands and what their browser says. */
  async #researchAnswerOf(
    user: string,
    given: readonly DatasetConsent[],
    moment: ConsentMoment,
  ): Promise<AnswerResearchQuestionInput> {
    const { identity } = this.#playerCalled(user);
    const { researchVersion, commercialLicenceVersion } =
      await this.#getResearchConsent.execute(identity);
    return {
      identity,
      research: given.includes('research'),
      commercialLicence: given.includes('commercial-licence'),
      shownAsGiven: [
        ...(researchVersion === undefined ? [] : (['research'] as const)),
        ...(commercialLicenceVersion === undefined ? [] : (['commercial-licence'] as const)),
      ],
      shown: DATASET_CONSENT_VERSIONS,
      moment,
      language: 'es',
      globalPrivacyControl: this.#devices.get(user)?.globalPrivacyControl ?? false,
    };
  }

  async acceptedAnEarlierVersion(): Promise<void> {
    // What the player accepted is the version of then: the next one makes it an earlier one.
  }

  async publishVersionThatAsksAgain(document: LegalDocument): Promise<void> {
    const version = currentVersionOf(document, this.#published) + 1;
    this.#published.push({ document, version, asksAgain: true });
  }

  async keptFirstAccessOf(user: string): Promise<Readonly<Record<string, unknown>>> {
    const kept = await this.#firstAccesses.findByIdentity(this.#playerCalled(user).identity);
    if (!kept) throw new Error(`${user} never opened the app`);
    return { ...kept.toSnapshot() };
  }

  async consentPointsShownTo(): Promise<readonly string[]> {
    throw new Error(
      'Only the device tells the points of the game consent: the scenario must be @screen',
    );
  }

  async toldWhyTheConsentIsApart(): Promise<boolean> {
    throw new Error('Only the device says why the consent is apart: the scenario must be @screen');
  }

  async openHowTheLeverIsFunded(): Promise<boolean> {
    throw new Error('Only the device shows how TheLever is funded: the scenario must be @screen');
  }

  async personalisedAdsAllowedFor(): Promise<boolean> {
    throw new Error('Only the device decides on personalised ads: the scenario must be @screen');
  }

  async toldAboutGlobalPrivacyControl(): Promise<boolean> {
    throw new Error('Only the device reads Global Privacy Control: the scenario must be @screen');
  }

  async browserOffersToInstall(): Promise<void> {
    throw new Error('Only the browser offers to install the app: the scenario must be @screen');
  }

  async reachHome(): Promise<void> {
    throw new Error('Only the device has a start: the scenario must be @screen');
  }

  async offeredToInstall(): Promise<boolean> {
    throw new Error('Only the device offers to install the app: the scenario must be @screen');
  }

  async closeInstallOffer(): Promise<void> {
    throw new Error('Only the device offers to install the app: the scenario must be @screen');
  }

  async letDaysPassOnTheDevice(): Promise<void> {
    throw new Error('Only the device keeps when it closed the offer: the scenario must be @screen');
  }

  async finishAGame(): Promise<void> {
    throw new Error('Only the device remembers a finished game: the scenario must be @screen');
  }

  async anonymousNoticeShownTo(): Promise<readonly string[]> {
    throw new Error('Only the device tells what anonymous means: the scenario must be @screen');
  }

  async declaredAgeOnTheDevice(user: string, age: number): Promise<void> {
    this.#declaredAges.set(this.#playerCalled(user).identity, age);
  }

  async chanceInvitesToDonate(): Promise<void> {
    throw new Error('Only the device draws the invitation to donate: the scenario must be @screen');
  }

  async supportLineSeenBy(): Promise<SupportLineView | undefined> {
    // Only the device draws the invitation to donate: the application shows no line.
    return undefined;
  }

  async supportCardSeenBy(): Promise<SupportInvitationView | undefined> {
    throw new Error('Only the device invites to donate: the scenario must be @screen');
  }

  async closeSupportCard(): Promise<void> {
    throw new Error('Only the device invites to donate: the scenario must be @screen');
  }

  #deviceOf(user: string): AcceptanceDevice {
    const device = this.#devices.get(user);
    if (!device) throw new Error(`The scenario brings in no device for ${user}`);
    return device;
  }

  /** Whether a device the scenario brought in uses the identity. */
  #broughtIn(identity: string): boolean {
    return [...this.#players].some(
      ([user, player]) => player.identity === identity && this.#devices.has(user),
    );
  }

  /** Whether the age was taken: without the month of who may be under 18, the screen asks for it. */
  async #declareBirth(user: string, birthYear: number, birthMonth?: number): Promise<boolean> {
    const { identity } = this.#playerCalled(user);
    try {
      await new DeclareAgeUseCase(this.#firstAccesses, this.#clock).execute({
        identity,
        birthYear,
        ...(birthMonth !== undefined && { birthMonth }),
      });
      this.#deviceOf(user).monthAsked = false;
      return true;
    } catch (error) {
      if (!(error instanceof MonthOfBirthNeededError)) throw error;
      this.#deviceOf(user).monthAsked = true;
      return false;
    }
  }

  async #accept(user: string, document: LegalDocument): Promise<void> {
    await new AcceptDocumentUseCase(this.#acceptances, this.#published, this.#clock).execute({
      identity: this.#playerCalled(user).identity,
      document,
      version: currentVersionOf(document, this.#published),
    });
  }

  async createRoom(host: string, choices: RoomChoices = {}): Promise<void> {
    const { ambience, deviceLanguage } = { ...DEFAULT_CHOICES, ...choices };
    await this.openRoomCreation(host);
    const player = this.#playerCalled(host);
    const { roomId, hostId } = await this.#createRoom.execute({
      ambience,
      hostNickname: host,
      hostIdentity: player.identity,
      hostAvatar: this.#avatarOnScreen(host),
      dilemmaLanguage: deviceLanguage,
      hostPlayedDilemmaIds: player.played,
    });
    this.#roomId = roomId;
    this.#host = host;
    player.playerId = hostId;
    player.roomId = roomId;
    await this.#screenOf(host);
  }

  /** What the single command that creates the room took, as the room keeps it. */
  async askedOnCreation(host: string): Promise<readonly ('nickname' | 'place' | 'nature')[]> {
    const state = await this.#roomStateOf(host);
    const nickname = state.players.find(({ playerId }) => playerId === state.playerId)?.nickname;
    return nickname === host ? ['nickname'] : [];
  }

  async isHost(player: string): Promise<boolean> {
    const state = await this.#roomStateOf(player);
    return state.hostId === state.playerId;
  }

  async roomCodeSeenBy(player: string): Promise<string> {
    return this.#codeSeenBy(player);
  }

  /** The link carries the code of the room, so it works if the code leads to the room. */
  async canShareInvitationLink(player: string): Promise<boolean> {
    return this.#codeLeadsToTheRoom(player);
  }

  /** The QR carries the invitation link, so it works if the code leads to the room. */
  async canShowQrFullScreen(player: string): Promise<boolean> {
    return this.#codeLeadsToTheRoom(player);
  }

  /** The application never knows what a device remembers: the scenarios tagged @screen. */
  async lastPlayedAs(): Promise<void> {
    throw new Error('Only the device remembers the last nickname: the scenario must be @screen');
  }

  async nicknameFieldSeenBy(): Promise<string> {
    throw new Error('Only the device shows the nickname field: the scenario must be @screen');
  }

  async openInvitation(player: string, method: InvitationMethod): Promise<void> {
    // The link and the QR carry the code of the room: every method ends up opening it by its code.
    void method;
    await this.typeRoomCode(player, await this.roomCodeSeenBy(this.#hostName()));
    await this.enterTypedCode(player);
  }

  /** The screen only holds the code: nothing asks the room server for it yet. */
  async typeRoomCode(player: string, code: string): Promise<void> {
    const typer = this.#introduce(player);
    typer.typedCode = code;
    typer.preview = undefined;
    typer.refusal = undefined;
  }

  async isOnJoinCodeScreen(player: string): Promise<boolean> {
    const { typedCode, preview, refusal } = this.#playerCalled(player);
    return typedCode !== undefined && preview === undefined && refusal === undefined;
  }

  async enterTypedCode(player: string): Promise<void> {
    const opener = this.#playerCalled(player);
    const code = opener.typedCode;
    if (code === undefined) throw new Error(`${player} presses to enter without typing a code`);
    try {
      const preview = await this.#getRoomPreview.execute({ code, identity: opener.identity });
      opener.roomId = preview.roomId;
      opener.preview = {
        host: preview.hostNickname,
        ambience: preview.ambience,
        variant: preview.variant,
        adultsOnly: preview.adultsOnly,
        compromisingDilemmas: preview.compromisingDilemmas,
        playerCount: preview.players.length,
        avatars: preview.players.map(({ avatar }) => avatarText(avatar)),
        minimumPlayers: MINIMUM_PLAYERS[preview.variant],
      };
      opener.previewPlayers = preview.players;
      opener.avatar = preview.suggestedAvatar;
      opener.refusal = undefined;
    } catch (error) {
      if (!(error instanceof RoomCodeNotFoundError)) throw error;
      opener.preview = undefined;
      opener.refusal = 'room-does-not-exist';
    }
  }

  async roomPreviewSeenBy(player: string): Promise<RoomPreview | undefined> {
    return this.#playerCalled(player).preview;
  }

  async typeNickname(): Promise<void> {
    throw new Error('Only the device has a nickname field: the scenario must be @screen');
  }

  async namesakeWarningSeenBy(): Promise<string | undefined> {
    throw new Error('Only the device warns about a namesake: the scenario must be @screen');
  }

  async confirmNickname(player: string, nickname: string): Promise<void> {
    const joiner = this.#playerCalled(player);
    if (!joiner.roomId) throw new Error(`The scenario has ${player} enter without opening a room`);
    try {
      const { playerId, joinedLate } = await this.#joinRoom.execute({
        roomId: joiner.roomId,
        nickname,
        identity: joiner.identity,
        avatar: this.#avatarOnScreen(player),
        playedDilemmaIds: joiner.played,
        ...(joiner.leavingRoomId && { leavingRoomId: joiner.leavingRoomId }),
      });
      joiner.leavingRoomId = undefined;
      joiner.playerId = playerId;
      joiner.refusal = undefined;
      joiner.askedForAnotherAvatar = false;
      await this.#screenOf(player);
      // Who joins a game in progress has it open at once, as their device would.
      if (joinedLate) await this.reconnect(player);
    } catch (error) {
      if (error instanceof RoomFullError) joiner.refusal = 'room-full';
      else if (error instanceof AdultsOnlyRoomError) joiner.refusal = 'adults-only';
      // Who was expelled from that game asks the host to come back, as their device does.
      else if (error instanceof PlayerExpelledError) await this.#askToComeBack(player);
      else if (error instanceof NicknameAndAvatarTakenError) joiner.askedForAnotherAvatar = true;
      else throw error;
    }
  }

  async joinRoom(player: string, nickname = player): Promise<void> {
    await this.tryToJoinRoom(player, nickname);
    const { refusal } = this.#playerCalled(player);
    if (refusal) throw new Error(`The scenario has ${player} join, but the room says ${refusal}`);
  }

  async tryToJoinRoom(player: string, nickname = player): Promise<void> {
    await this.openInvitation(player, 'code');
    await this.confirmNickname(player, nickname);
  }

  async joinRefusalSeenBy(player: string): Promise<JoinRefusal | undefined> {
    return this.#playerCalled(player).refusal;
  }

  async waitsToComeBack(player: string): Promise<boolean> {
    await this.#followRequestToComeBack(player);
    return this.#playerCalled(player).comingBack;
  }

  async requestToComeBackSeenBy(viewer: string): Promise<string | undefined> {
    return (await this.#roomStateOf(viewer)).requestsToComeBack[0]?.nickname;
  }

  async answerRequestToComeBack(viewer: string, player: string, letIn: boolean): Promise<void> {
    const asking = (await this.#roomStateOf(viewer)).requestsToComeBack.find(
      ({ nickname }) => nickname === player,
    );
    if (!asking) throw new Error(`${viewer} is not asked about ${player}`);
    await this.#answerRequestToComeBack.execute({
      roomId: this.#currentRoomId(),
      hostId: this.#playerIdOf(viewer),
      playerId: asking.playerId,
      letIn,
    });
    // The device of whoever asked learns the answer at once, as it would on its next check.
    await this.#followRequestToComeBack(player);
  }

  async cancelRequestToComeBack(player: string): Promise<void> {
    const leaving = this.#playerCalled(player);
    await this.#cancelRequestToComeBack.execute({
      roomId: this.#currentRoomId(),
      identity: leaving.identity,
    });
    leaving.comingBack = false;
  }

  async isInTheRoom(player: string): Promise<boolean> {
    const { playerId } = this.#playerCalled(player);
    if (!playerId) return false;
    const { players } = await this.#roomStateOf(this.#hostName());
    return players.some((seen) => seen.playerId === playerId);
  }

  async isInTheLobby(player: string): Promise<boolean> {
    if (!(await this.isInTheRoom(player))) return false;
    return (await this.#roomStateOf(player)).currentGameId === null;
  }

  async playersSeenBy(viewer: string): Promise<PlayerView[]> {
    const { players } = await this.#screenOf(viewer);
    return players.map(({ nickname, avatar }) => ({ nickname, avatar: avatarText(avatar) }));
  }

  async avatarSeenBy(player: string): Promise<string> {
    if (!this.#playerCalled(player).playerId) return avatarText(this.#avatarOnScreen(player));
    const state = await this.#roomStateOf(player);
    const own = state.players.find(({ playerId }) => playerId === state.playerId);
    if (!own) throw new Error(`${player} is not in the room`);
    return avatarText(own.avatar);
  }

  async chooseAnotherAvatar(player: string): Promise<string> {
    const { playerId, previewPlayers } = this.#playerCalled(player);
    const inside = playerId
      ? (await this.#roomStateOf(player)).players.map(({ avatar }) => avatar)
      : previewPlayers.map(({ avatar }) => avatar);
    const taken = new Set([...inside.map(avatarText), await this.avatarSeenBy(player)]);
    const free = AvatarVO.all().find((avatar) => !taken.has(avatarText(avatar)));
    if (!free) throw new Error('The room has no free avatar left');

    await this.chooseAvatar(player, avatarText(free));
    return avatarText(free);
  }

  /** Before entering, the screen keeps it; in the room, the room decides. */
  async chooseAvatar(player: string, avatar: string): Promise<void> {
    const chooser = this.#playerCalled(player);
    const chosen = avatarFrom(avatar);
    if (!chooser.playerId) {
      chooser.avatar = chosen;
      return;
    }
    const { nickname } = await this.#inTheRoom(chooser.playerId);
    await this.#changeProfileOf(player, { nickname, ...chosen });
  }

  async changeNickname(player: string, nickname: string): Promise<void> {
    const { playerId } = this.#playerCalled(player);
    if (!playerId) throw new Error(`${player} is not in the room`);
    const { avatar } = await this.#inTheRoom(playerId);
    await this.#changeProfileOf(player, {
      nickname,
      face: avatar.face,
      hair: avatar.hair,
      color: avatar.color,
    });
  }

  async editMarksSeenBy(): Promise<string[]> {
    throw new Error('Only the device shows the edit mark: the scenario must be @screen');
  }

  async lobbyGridSeenBy(): Promise<{ rows: number[]; nicknamesBelow: boolean }> {
    throw new Error('Only the device lays out the lobby: the scenario must be @screen');
  }

  async brandShownTo(): Promise<boolean> {
    throw new Error('Only the device shows the name of TheLever: the scenario must be @screen');
  }

  /** The email of the account of that identity, as Identity knows it; none for a device. */
  #emailOf(identity: string): string | null {
    return [...this.#emails].find(([, owner]) => owner === identity)?.[0] ?? null;
  }

  /** The player as the room keeps them. */
  async #inTheRoom(playerId: string) {
    const room = await this.#roomRepository.findById(this.#currentRoomId());
    const player = room?.players.find(({ id }) => id === playerId);
    if (!player) throw new Error(`${playerId} is not in the room`);
    return player;
  }

  async #changeProfileOf(
    player: string,
    profile: {
      readonly nickname: string;
      readonly face: string;
      readonly hair: string;
      readonly color: string;
    },
  ): Promise<void> {
    const chooser = this.#playerCalled(player);
    try {
      await this.#changeProfile.execute({
        roomId: this.#currentRoomId(),
        playerId: chooser.playerId as string,
        ...profile,
      });
      chooser.askedForAnotherAvatar = false;
    } catch (error) {
      if (!(error instanceof NicknameAndAvatarTakenError)) throw error;
      chooser.askedForAnotherAvatar = true;
    }
  }

  async askedToChooseAnotherAvatar(player: string): Promise<boolean> {
    return this.#playerCalled(player).askedForAnotherAvatar;
  }

  async settingsSeenBy(viewer: string): Promise<SettingsView> {
    return (await this.#screenOf(viewer)).settings;
  }

  async changeSettings(host: string, changes: Partial<SettingsView>): Promise<void> {
    await this.#changeRoomSettings.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
      changes: changes as Parameters<ChangeRoomSettingsUseCase['execute']>[0]['changes'],
    });
  }

  /** The application turns down a change from anyone but the host: the screen offers none. */
  async canChangeSettings(player: string): Promise<boolean> {
    return this.#accepts(
      () =>
        this.#changeRoomSettings.execute({
          roomId: this.#currentRoomId(),
          playerId: this.#playerIdOf(player),
          changes: {},
        }),
      NotHostError,
    );
  }

  async roundsSeenBy(viewer: string): Promise<RoundView[]> {
    return (await this.#screenOf(viewer)).rounds.map(roundViewOf);
  }

  /**
   * As the lobby does: each round keeps its id in its position, and those beyond are new; then the
   * player puts the dilemma of each specific round that names one.
   */
  async setRounds(player: string, rounds: readonly RoundSetting[]): Promise<void> {
    const current = (await this.#roomStateOf(player)).rounds;
    await this.#changeRounds(
      player,
      rounds.map((round, index) => roundChangeOfSetting(round, current[index]?.roundId)),
    );
    for (const [index, round] of rounds.entries()) {
      if (round.origin === 'specific' && round.dilemmaId !== undefined) {
        await this.#putRoundDilemma(player, index + 1, round.dilemmaId);
      }
    }
  }

  async tryToSetRound(player: string, round: number, setting: RoundSetting): Promise<boolean> {
    const rounds = (await this.#roomStateOf(player)).rounds;
    const id = this.#roundAt(rounds, round).roundId;
    const changes = rounds.map((other) =>
      other.roundId === id ? roundChangeOfSetting(setting, id) : roundChangeOf(other),
    );
    return this.#accepts(
      async () => {
        await this.#changeRounds(player, changes);
        if (setting.origin === 'specific' && setting.dilemmaId !== undefined) {
          await this.#putRoundDilemma(player, round, setting.dilemmaId);
        }
      },
      ...ROUND_REFUSALS,
    );
  }

  /** The player puts that dilemma in that round, taking out the one they had put in it before. */
  async #putRoundDilemma(player: string, round: number, dilemmaId: string): Promise<void> {
    const seen = this.#roundAt((await this.#roomStateOf(player)).rounds, round);
    if (seen.origin !== 'random' && seen.putBy === 'you') {
      if (seen.dilemma?.dilemmaId === dilemmaId) return;
      await this.#clearRound(player, seen.roundId);
    }
    await this.#chooseRoundDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      roundId: seen.roundId,
      dilemmaId,
    });
  }

  async tryToAddRound(player: string): Promise<boolean> {
    const rounds = (await this.#roomStateOf(player)).rounds.map(roundChangeOf);
    return this.#accepts(
      () =>
        this.#changeRounds(player, [
          ...rounds,
          { origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
        ]),
      InvalidRoomSettingError,
    );
  }

  async tryToRemoveRound(player: string, round: number): Promise<boolean> {
    const rounds = (await this.#roomStateOf(player)).rounds;
    const { roundId } = this.#roundAt(rounds, round);
    const changes = rounds.filter((other) => other.roundId !== roundId).map(roundChangeOf);
    return this.#accepts(
      () => this.#changeRounds(player, changes),
      InvalidRoomSettingError,
      RoundOfAnotherPlayerError,
    );
  }

  /** Whether from the catalog or their own, the lobby sends the same command. */
  async chooseRoundDilemma(player: string, round: number, dilemmaId: string): Promise<boolean> {
    try {
      await this.#putRoundDilemma(player, round, dilemmaId);
      return true;
    } catch (error) {
      if (error instanceof RoundTakenError) this.#roundTakenTold.set(player, round);
      if (ROUND_REFUSALS.some((refusal) => error instanceof refusal)) return false;
      throw error;
    }
  }

  /**
   * The lobby offers to put the dilemma of a specific or a new round nobody put yet, and to change
   * it to whoever put it.
   */
  async canChooseRoundDilemma(player: string, round: number): Promise<boolean> {
    const seen = this.#roundAt((await this.#screenOf(player)).rounds, round);
    return seen.origin !== 'random' && seen.putBy !== 'another';
  }

  async clearRoundDilemma(player: string, round: number): Promise<void> {
    const { roundId } = this.#roundAt((await this.#roomStateOf(player)).rounds, round);
    await this.#clearRound(player, roundId);
  }

  async #clearRound(player: string, roundId: number): Promise<void> {
    await this.#clearRoundDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      roundId,
    });
  }

  /**
   * The lobby offers to take out the dilemma of a round only to whoever put it; the host empties the
   * round of another player, which is not the same.
   */
  async canClearRoundDilemma(player: string, round: number): Promise<boolean> {
    const seen = this.#roundAt((await this.#screenOf(player)).rounds, round);
    return seen.origin !== 'random' && seen.putBy === 'you';
  }

  /**
   * Anyone whose id or nickname is in what the viewer has of the rounds. That a dilemma is theirs
   * only tells the one who chose it what they already know.
   */
  async choosersSeenBy(viewer: string): Promise<string[]> {
    const { rounds, players } = await this.#screenOf(viewer);
    const seen = JSON.stringify(rounds);
    return players
      .filter(({ playerId, nickname }) => seen.includes(playerId) || seen.includes(nickname))
      .map(({ nickname }) => nickname);
  }

  async gapWarningSeenBy(viewer: string): Promise<number | undefined> {
    const { rounds, players, minimumPlayersForTheGap } = await this.#screenOf(viewer);
    const withTheGap = rounds.some((round) => round.origin !== 'random' && round.hasGap);
    return withTheGap && players.length < minimumPlayersForTheGap
      ? minimumPlayersForTheGap
      : undefined;
  }

  async playedOnTheirDevice(player: string, dilemmaIds: readonly string[]): Promise<void> {
    const known = this.#introduce(player);
    known.played = [...dilemmaIds];
    if (known.playerId) await this.joinRoom(player);
  }

  async searchDilemmas(player: string, text?: string): Promise<string[]> {
    const { dilemmas } = await this.#searchDilemmas.execute({
      roomId: this.#currentRoomId(),
      identity: this.#playerCalled(player).identity,
      ...(text && { text }),
    });
    return dilemmas.map(({ dilemmaId }) => dilemmaId);
  }

  async searchDilemmaPages(player: string, pages: number): Promise<string[][]> {
    const found: string[][] = [];
    let after: string | undefined;
    for (let page = 0; page < pages; page += 1) {
      const { dilemmas, next } = await this.#searchDilemmas.execute({
        roomId: this.#currentRoomId(),
        identity: this.#playerCalled(player).identity,
        ...(after !== undefined && { after }),
      });
      found.push(dilemmas.map(({ dilemmaId }) => dilemmaId));
      if (next === undefined) break;
      after = next;
    }
    return found;
  }

  catalogEntryOf(dilemmaId: string): CatalogEntry {
    return catalogEntryOf(dilemmaId);
  }

  async expel(host: string, player: string): Promise<void> {
    await this.#expel(host, player);
  }

  /** The application turns down an expulsion it does not allow: the screen offers none. */
  async canExpel(host: string, player: string): Promise<boolean> {
    return this.#accepts(() => this.#expel(host, player), GameInProgressError);
  }

  async startGame(host: string): Promise<void> {
    const { players, minimumPlayers } = await this.#roomStateOf(host);
    for (let count = players.length; count < minimumPlayers; count++) {
      this.#fillers += 1;
      await this.joinRoom(`Filler ${this.#fillers}`);
    }
    await this.#start(host);
  }

  async tryToStartGame(host: string): Promise<void> {
    await this.#accepts(() => this.#start(host), NotEnoughPlayersError, GameInProgressError);
  }

  async currentGameSeenBy(player: string): Promise<string | undefined> {
    return (await this.#roomStateOf(player)).currentGameId ?? undefined;
  }

  async dilemmasOfTheGame(): Promise<string[]> {
    const { dilemmas: played } = await this.#gameStateOf(this.#hostName());
    return played.map(({ dilemmaId }) => dilemmaId);
  }

  /** As the game keeps it: the room may change after the game started. */
  // Ambiences, compromising dilemmas and the content of the rounds

  /** Whether the application creates a room of each ambience for the player, in a room of its own. */
  async ambiencesToCreateWith(player: string): Promise<AmbienceOption[]> {
    return Promise.all(
      AMBIENCES.map(async (ambience) => ({
        ambience,
        described: true,
        offBecause: (await this.#createsARoomOf(player, ambience))
          ? null
          : ('only-adults' as const),
        ...badgesOf(configurationOf(ambience)),
      })),
    );
  }

  /** The application has no ambience it takes unless one is chosen. */
  async ambienceChosenBeforehand(): Promise<boolean> {
    return false;
  }

  /** The application takes no ambience but the one chosen, so nothing is on beforehand. */
  async noFilterOnBeforehand(): Promise<boolean> {
    return false;
  }

  async canCreateRoomWithoutAmbience(player: string): Promise<boolean> {
    return this.#createsARoomOf(player, '');
  }

  /** A room of its own, so the room of the scenario stays the only one it has. */
  async #createsARoomOf(player: string, ambience: string): Promise<boolean> {
    const { identity } = this.#playerCalled(player);
    return this.#accepts(
      () =>
        new CreateRoomUseCase(
          new InMemoryRoomRepository(),
          this.#catalog,
          new SequentialIdGenerator(),
          new SequentialRandomness(),
          this.#clock,
          this.#sealProvider,
          this.#usage,
        ).execute({
          ambience,
          hostNickname: player,
          hostIdentity: identity,
          hostAvatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
          dilemmaLanguage: DEFAULT_CHOICES.deviceLanguage,
        }),
      MinorInRoomError,
      InvalidRoomSettingError,
    );
  }

  async ambienceSeenBy(viewer: string): Promise<AmbienceOrCustom> {
    return (await this.#screenOf(viewer)).ambience;
  }

  /** The badges follow the variant, whose minimum the domain fixes. */
  async minimumPlayersOfTheVariantsSeenBy(): Promise<
    Readonly<Record<'nominal' | 'anonymous', number>>
  > {
    return MINIMUM_PLAYERS;
  }

  /** The application has no settings left open: the room takes the change at once. */
  async makeAnonymousInTheSettings(host: string): Promise<void> {
    await this.changeSettings(host, { variant: 'anonymous' });
  }

  async ambienceCardSeenBy(host: string): Promise<AmbienceCardView> {
    const { ambience, settings, minimumPlayers } = await this.#screenOf(host);
    return { ambience, minimumPlayers, markedAnonymous: settings.variant === 'anonymous' };
  }

  async minimumPlayersSeenBy(viewer: string): Promise<number> {
    return (await this.#screenOf(viewer)).minimumPlayers;
  }

  ambiencesSayWhatTheyAdd(): Promise<boolean> {
    throw new Error(
      'Only the device shows the lines of the ambiences: the scenario must be @screen',
    );
  }

  // The ways to play, and who creates the room

  /**
   * The ways the application lets the player play, past the first access as the room server asks
   * for it: creating a room, and sending a game.
   */
  async waysToPlaySeenBy(player: string): Promise<readonly WayToPlay[]> {
    const { identity } = this.#introduce(player);
    if (!(await this.#passesTheFirstAccess(player))) return [];
    const ways: WayToPlay[] = [];
    const { roomId } = await new CreateRoomUseCase(
      new InMemoryRoomRepository(),
      this.#catalog,
      new SequentialIdGenerator(),
      new SequentialRandomness(),
      this.#clock,
      this.#sealProvider,
      new InMemoryUsage(),
    ).execute({
      ambience: DEFAULT_CHOICES.ambience,
      hostNickname: player,
      hostIdentity: identity,
      hostAvatar: FIRST_AVATAR,
      dilemmaLanguage: DEFAULT_CHOICES.deviceLanguage,
    });
    if (roomId) ways.push('play-live');
    const refusal = await this.#refusalToSend(player, {
      nickname: player,
      members: [SOMEONE_ELSE],
    });
    if (refusal === undefined) ways.push('send-to-the-group');
    return ways;
  }

  /** The join screen comes with its field of the code empty. */
  async chooseToJoinWithACode(player: string): Promise<void> {
    await this.typeRoomCode(player, '');
  }

  /** The room of the scenario stays the room the driver plays: this one only its host uses. */
  async createRoomOfTheirOwn(host: string): Promise<string> {
    const [roomId, scenarioHost] = [this.#roomId, this.#host];
    await this.createRoom(host);
    const { code } = await this.#ownRoomStateOf(host);
    [this.#roomId, this.#host] = [roomId, scenarioHost];
    return code;
  }

  async isAloneInTheirOwnRoom(player: string): Promise<boolean> {
    const { players, hostId, playerId } = await this.#ownRoomStateOf(player);
    return players.length === 1 && hostId === playerId;
  }

  /** As the join screen, which then knows the room it comes from. */
  async enterCodeFromTheLobby(player: string, code: string): Promise<void> {
    const device = this.#playerCalled(player);
    const leavingRoomId = device.roomId;
    await this.typeRoomCode(player, code);
    await this.enterTypedCode(player);
    device.leavingRoomId = leavingRoomId;
    device.screen = undefined;
  }

  offerToJoinAnotherRoomSeenBy(): Promise<boolean> {
    throw new Error('Only the device decides on the offer: the scenario must be @screen');
  }

  // The rounds of the lobby, folded

  roundsOfTheLobbySeenBy(): Promise<LobbyRoundView[]> {
    throw new Error('Only the device folds the rounds: the scenario must be @screen');
  }

  toggleRoundInTheLobby(): Promise<void> {
    throw new Error('Only the device folds the rounds: the scenario must be @screen');
  }

  /** The lobby of the room `player` is in, which may not be the room of the scenario. */
  async #ownRoomStateOf(player: string): Promise<GetRoomStateOutput> {
    const { roomId } = this.#playerCalled(player);
    if (!roomId) throw new Error(`${player} is in no room`);
    return this.#getRoomState.execute({
      roomId,
      playerId: this.#playerIdOf(player),
      language: this.#languageOf(player),
    });
  }

  markAnonymousOnTheOpenSettings(): Promise<void> {
    throw new Error('Only the device keeps settings unsaved: the scenario must be @screen');
  }

  openSettingsSeenBy(): Promise<OpenSettingsView | undefined> {
    throw new Error('Only the device has the settings open: the scenario must be @screen');
  }

  chooseAmbience(): Promise<void> {
    throw new Error('Only the device keeps an ambience unsaved: the scenario must be @screen');
  }

  closeTheOpenSettings(): Promise<void> {
    throw new Error('Only the device has the settings open: the scenario must be @screen');
  }

  /** The settings save the ambience the host chose, which the room sets as it says. */
  async saveAmbience(host: string, ambience: Ambience): Promise<void> {
    const { ambiences } = await this.#roomStateOf(host);
    if (!ambiences) throw new Error(`${host} is not given the ambiences, as only the host is`);
    await this.#changeRoomSettings.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
      changes: { ambience },
    });
  }

  /** Whether the application takes the choice: tried on a copy of the room, which stays as it is. */
  async ambiencesInTheSettings(host: string): Promise<AmbienceOption[]> {
    return Promise.all(
      AMBIENCES.map(async (ambience) => ({
        ambience,
        described: true,
        ...badgesOf(configurationOf(ambience)),
        offBecause: (await this.#onACopyOfTheRoom(host, (rooms, playerId) =>
          this.#changeSettingsOn(rooms, playerId, { ambience }),
        ))
          ? null
          : ('minor-in-room' as const),
      })),
    );
  }

  async adultsOnlySwitchSeenBy(host: string): Promise<SwitchView> {
    const on = (await this.#screenOf(host)).settings.adultsOnly;
    const takes = await this.#onACopyOfTheRoom(host, (rooms, playerId) =>
      this.#changeSettingsOn(rooms, playerId, { adultsOnly: true }),
    );
    return { on, offBecause: on || takes ? null : 'minor-in-room' };
  }

  /** The application turns compromising dilemmas off in a room that is not anonymous. */
  async compromisingSwitchSeenBy(host: string): Promise<SwitchView> {
    const on = (await this.#screenOf(host)).settings.compromisingDilemmas;
    const turnedOn = await this.#settingsOnACopy(host, { compromisingDilemmas: true });
    return { on, offBecause: turnedOn.compromisingDilemmas ? null : 'only-anonymous' };
  }

  /** Whether the application keeps a value other than any in each part of the content of that round. */
  async contentChoicesFor(host: string, round: number): Promise<ContentChoices> {
    const asked = { age: 'adults-only', compromising: 'yes' } as const;
    const rounds = (await this.#roomStateOf(host)).rounds.map(roundChangeOf);
    const changed = rounds.map((other, index) =>
      index === round - 1 && other.origin === 'random' ? { ...other, content: asked } : other,
    );
    const rooms = await this.#copyOfTheRoom();
    await new ChangeRoundsUseCase(rooms, new InMemoryPlayerNotifier()).execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
      rounds: changed,
    });
    const room = await rooms.findById(this.#currentRoomId());
    const set = room?.settings.toSnapshot().rounds[round - 1];
    return {
      age: set?.origin === 'random' && set.content.age === asked.age,
      compromising: set?.origin === 'random' && set.content.compromising === asked.compromising,
    };
  }

  /** The settings a copy of the room takes with the change. */
  async #settingsOnACopy(host: string, changes: RoomSettingsChanges) {
    const rooms = await this.#copyOfTheRoom();
    await this.#changeSettingsOn(rooms, this.#playerIdOf(host), changes);
    const room = await rooms.findById(this.#currentRoomId());
    if (!room) throw new Error('The copy of the room is lost');
    return room.settings.toSnapshot();
  }

  /** Whether the command goes through on a copy of the room, or the application refuses it. */
  async #onACopyOfTheRoom(
    host: string,
    command: (rooms: InMemoryRoomRepository, playerId: string) => Promise<unknown>,
  ): Promise<boolean> {
    const rooms = await this.#copyOfTheRoom();
    return this.#accepts(() => command(rooms, this.#playerIdOf(host)), MinorInRoomError);
  }

  async #copyOfTheRoom(): Promise<InMemoryRoomRepository> {
    const room = await this.#roomRepository.findById(this.#currentRoomId());
    if (!room) throw new Error('The scenario has no room');
    const rooms = new InMemoryRoomRepository();
    await rooms.save(Room.restore(room.toSnapshot()));
    return rooms;
  }

  #changeSettingsOn(rooms: InMemoryRoomRepository, playerId: string, changes: RoomSettingsChanges) {
    return new ChangeRoomSettingsUseCase(rooms, new InMemoryPlayerNotifier()).execute({
      roomId: this.#currentRoomId(),
      playerId,
      changes,
    });
  }

  async searchWithMarks(player: string): Promise<MarkedDilemma[]> {
    const dilemmas = [];
    let after: string | undefined;
    do {
      const page = await this.#searchDilemmas.execute({
        roomId: this.#currentRoomId(),
        identity: this.#playerCalled(player).identity,
        ...(after !== undefined && { after }),
      });
      dilemmas.push(...page.dilemmas);
      after = page.next;
    } while (after !== undefined);
    return dilemmas.map(({ dilemmaId, minimumAge, compromising }) => ({
      dilemmaId,
      markedAdultsOnly: minimumAge === 18,
      markedCompromising: compromising,
    }));
  }

  /** Who is not the host is told, in a room that includes them. */
  async warnedAboutCompromisingDilemmas(player: string): Promise<boolean> {
    const { settings, hostId, playerId } = await this.#screenOf(player);
    return settings.compromisingDilemmas && hostId !== playerId;
  }

  async leaveFromTheWarning(player: string): Promise<void> {
    await this.leave(player);
  }

  /** The search only finds what suits the room. */
  async onlySuitableDilemmasExplainedTo(): Promise<boolean> {
    return true;
  }

  async settingsOfTheGame(): Promise<GameSettingsView> {
    const game = await this.#gameRepository.findById(this.#currentGameId());
    if (!game) throw new Error('The game of the room is not saved');
    return game.settings;
  }

  newDilemmasSetForRandomRounds(count: number): number {
    return explorationSlotsFor(count);
  }

  // Rounds

  async startDecisionPhase(
    dilemmaCount?: number,
    { roundsOfTheAmbience = false }: { readonly roundsOfTheAmbience?: boolean } = {},
  ): Promise<void> {
    const host = this.#hostName();
    const rounds =
      dilemmaCount === undefined || roundsOfTheAmbience
        ? undefined
        : roundsForAGameOf(
            await this.roundsSeenBy(host),
            dilemmaCount,
            await this.#dilemmasPutByAnyone(),
          );
    if (rounds) await this.setRounds(host, rounds);
    await this.startGame(host);

    // Every player has the game open, as their device would after the game starts.
    for (const player of this.#players.keys()) {
      // Who was expelled from the lobby has no room to open.
      if (this.#players.get(player)?.playerId && (await this.isInTheRoom(player))) {
        await this.reconnect(player);
      }
    }
  }

  /** The dilemmas each player in the room sees they put in a round. */
  async #dilemmasPutByAnyone(): Promise<string[]> {
    const put: string[] = [];
    for (const [name, player] of this.#players) {
      if (!player.playerId || !(await this.isInTheRoom(name))) continue;
      for (const round of await this.roundsSeenBy(name)) {
        if (round.origin !== 'random' && round.dilemmaId) put.push(round.dilemmaId);
      }
    }
    return put;
  }

  async messagesReceivedByOthers(player: string): Promise<object[]> {
    const playerId = this.#playerIdOf(player);
    return [...this.#players.values()]
      .map((other) => other.playerId)
      .filter((id): id is string => id !== undefined && id !== playerId)
      .flatMap((id) => this.#notifier.receivedBy(id));
  }

  async votesCastBy(player: string): Promise<string[]> {
    return (this.#votes.get(player) ?? []).map(({ vote }) => vote);
  }

  /** The person in the gap answers on the only screen they have: without a vote. */
  async answer(player: string, plan: AnswerPlan = {}): Promise<void> {
    const dilemma = await this.#roundDilemmaOf(player);
    const { playersToPredict } = await this.#gameStateOf(player);
    const anonymous = (await this.#currentGame()).settings.variant === 'anonymous';
    const predicted = (playerId: string): string => {
      const vote = plan.predictions?.find(
        (prediction) => this.#playerIdOf(prediction.player) === playerId,
      )?.vote;
      return voteIn(dilemma, vote);
    };
    const aboutThem = await this.aboutThemSeenBy(player);
    const draft = {
      dilemmaId: dilemma.dilemmaId,
      vote: aboutThem ? null : voteIn(dilemma, plan.vote),
      votePredictions:
        plan.votePredictions === false
          ? []
          : playersToPredict.map((playerId) => ({ playerId, vote: predicted(playerId) })),
      // The screen of an anonymous room starts at the even split and finishes with Ready.
      ...(anonymous && {
        ...(plan.distribution && {
          distributionPrediction: plan.distribution.map(({ option, share }) => ({
            optionId: voteIn(dilemma, option),
            share,
          })),
        }),
        ready: plan.ready ?? true,
      }),
    };
    if (plan.afterSeconds !== undefined) {
      // The player takes that long since the round started, if it has not passed already.
      const startedAt = (await this.#currentGame()).round?.startedAt.getTime() ?? 0;
      const at = startedAt + plan.afterSeconds * 1000;
      this.#clock.advance(Math.max(0, at - this.#clock.now().getTime()));
    }
    this.#drafts.set(player, draft);
    await this.#send(player, draft);
  }

  async predictDistribution(
    player: string,
    shares: readonly { readonly option: string; readonly share: number }[],
  ): Promise<void> {
    if (!(await this.#savedAnswerOf(player)) && !(await this.aboutThemSeenBy(player))) {
      await this.vote(player);
    }
    const draft = await this.#draftOrPersonInTheGap(player);
    draft.distributionPrediction = shares.map(({ option, share }) => ({
      optionId: optionIdOf(draft.dilemmaId, option),
      share,
    }));
    await this.#send(player, draft);
  }

  /** The screen moves the bars with the prediction of the domain, and sends it when the player lets go. */
  async moveDistributionShare(player: string, option: number, share: number): Promise<void> {
    const saved = await this.#savedAnswerOf(player);
    if (!saved?.distributionPrediction) throw new Error(`${player} has no distribution prediction`);
    const { options } = await this.#roundDilemmaOf(player);
    const draft = this.#draftOf(player);
    draft.distributionPrediction = [
      ...new DistributionPredictionVO(saved.distributionPrediction).withShare(
        options[option]!.optionId,
        share,
      ).shares,
    ];
    await this.#send(player, draft);
  }

  async pressReady(player: string): Promise<void> {
    const draft = this.#draftOf(player);
    draft.ready = true;
    await this.#send(player, draft);
  }

  /**
   * The application turns down an answer without a vote, prediction or not, as it does the vote
   * predictions: there is no prediction of the distribution without a vote to go with it.
   */
  async canPredictDistribution(player: string): Promise<boolean> {
    const { dilemmaId, options } = await this.#roundDilemmaOf(player);
    return this.#accepts(
      () =>
        this.#answerDilemma.execute({
          roomId: this.#currentRoomId(),
          playerId: this.#playerIdOf(player),
          language: this.#languageOf(player),
          dilemmaId,
          vote: '',
          distributionPrediction: [
            ...DistributionPredictionVO.even(options.map(({ optionId }) => optionId)).shares,
          ],
        }),
      VoteMissingError,
    );
  }

  async distributionPredictionSeenBy(player: string) {
    const saved = await this.#savedAnswerOf(player);
    if (!saved?.distributionPrediction) return undefined;
    const { options } = await this.#roundDilemmaOf(player);
    const prediction = new DistributionPredictionVO(saved.distributionPrediction);
    return {
      shares: options.map(({ optionId }) => prediction.shareOf(optionId)),
      vote: options.findIndex(({ optionId }) => optionId === saved.vote),
    };
  }

  async distributionSlidersSeenBy(): Promise<number> {
    throw new Error('The scenario checks the screen: it must be @screen');
  }

  async rankingSeenBy(viewer: string) {
    return this.#rankingIn(await this.#gameStateOf(viewer));
  }

  /** The ranking of a state, each player with the names of the titles they won. */
  #rankingIn({
    ranking,
    results,
  }: Pick<GetGameStateOutput, 'ranking' | 'results'>): RankedView[] | undefined {
    return ranking?.map(({ playerId, position, points, mentalist }) => ({
      player: this.#nameOf(playerId),
      position,
      points,
      mentalist,
      titles: (results?.titles ?? [])
        .filter(({ winners }) => winners.some(({ playerIds }) => playerIds.includes(playerId)))
        .map(({ title }) => TITLE_NAMES[title]),
    }));
  }

  /** Whether the state of the player has who knows them best. */
  async knownBestSeenBy(viewer: string): Promise<boolean> {
    const { results } = await this.#gameStateOf(viewer);
    return (results?.knownBestBy ?? null) !== null;
  }

  /**
   * The screen of the results the state of the player is on. In a nominal room, each title won,
   * who knows them best and the ranking; in an anonymous one, each title won but El Mentalista,
   * whom the ranking marks, the screens of the group with a dilemma and the ranking.
   */
  async resultsScreenSeenBy(viewer: string): Promise<ResultsScreenView | undefined> {
    const { state, titles, last, open, anonymous } = await this.#resultsOf(viewer);
    const { stage, results, dilemmas } = state;
    if (stage.kind !== 'results') return undefined;
    const step = this.#shownIn(viewer, last, open);
    const ranking = (): ResultsScreenView =>
      open
        ? { kind: 'ranking' }
        : {
            kind: 'ranking-wait',
            missing: state.players
              .filter(({ connected, left }) => connected && !left)
              .filter(({ playerId }) => !state.readyToMoveOn.includes(playerId))
              .map(({ playerId }) => this.#nameOf(playerId)),
          };
    const title = titles[step];
    const positionOf = (dilemmaId: string | undefined) =>
      dilemmaId === undefined
        ? null
        : dilemmas.findIndex((dilemma) => dilemma.dilemmaId === dilemmaId) + 1;
    if (title) {
      return {
        kind: 'title',
        title: TITLE_NAMES[title.title],
        winners: title.winners.map(({ playerIds }) => playerIds.map((id) => this.#nameOf(id))),
        withAvatarsAndFacts: true,
        facts: title.winners.map(({ count, dilemmaId }) => ({
          count,
          dilemma: positionOf(dilemmaId),
        })),
        runnersUp: title.runnersUp.map(({ playerIds }) => playerIds.map((id) => this.#nameOf(id))),
      };
    }
    if (anonymous) {
      const group = [
        { which: 'divided' as const, dilemma: results?.mostDivisiveDilemma },
        { which: 'united' as const, dilemma: results?.mostUnanimousDilemma },
      ].flatMap(({ which, dilemma }) =>
        dilemma
          ? [{ kind: 'group' as const, which, dilemma: positionOf(dilemma.dilemmaId) ?? 0 }]
          : [],
      );
      return step < last ? (group[step - titles.length] ?? ranking()) : ranking();
    }
    if (step === titles.length) {
      return {
        kind: 'known-best',
        by: (results?.knownBestBy?.playerIds ?? []).map((id) => this.#nameOf(id)),
      };
    }
    return ranking();
  }

  /**
   * The results as the web lists their screens: each title with a screen, and in an anonymous room
   * the screens of the group with a dilemma, or in a nominal one who knows you best, then the
   * ranking, which opens at the last step of the group.
   */
  async #resultsOf(viewer: string) {
    const state = await this.#gameStateOf(viewer);
    const anonymous = (await this.#currentGame()).settings.variant === 'anonymous';
    const titles = (state.results?.titles ?? []).filter(
      ({ title }) => !anonymous || title !== 'el-mentalista',
    );
    const group = [state.results?.mostDivisiveDilemma, state.results?.mostUnanimousDilemma].filter(
      Boolean,
    ).length;
    const last = titles.length + (anonymous ? group : 1);
    const open = state.stage.kind === 'results' && (state.stage.step ?? 0) >= Math.min(1, last);
    return { state, titles, last, open, anonymous };
  }

  /**
   * The screen of the results the device of the player shows, as the web keeps it: the first at
   * the start, and the ranking once it opens for everyone.
   */
  #shownIn(player: string, last: number, open: boolean): number {
    const key = `${this.#currentGameId()}|${player}`;
    const seen = this.#resultsShown.get(key);
    if (seen && (seen.open || !open)) return seen.index;
    const index = open ? last : 0;
    this.#resultsShown.set(key, { index, open });
    return index;
  }

  #show(player: string, index: number, open: boolean): void {
    this.#resultsShown.set(`${this.#currentGameId()}|${player}`, { index, open });
  }

  /**
   * Before the ranking opens, the device goes on to the next screen on its own and, reaching the
   * ranking, is ready for it; waiting there, it does nothing more. Whether that was all.
   */
  async #goesOnAlone(player: string): Promise<boolean> {
    const { state, last, open } = await this.#resultsOf(player);
    if (state.stage.kind !== 'results' || open) return false;
    const index = this.#shownIn(player, last, open);
    if (index >= last) return true;
    this.#show(player, index + 1, open);
    if (index + 1 === last) await this.#getReadyToMoveOn.execute(await this.#moveOnBy(player));
    return true;
  }

  async goToTheRanking(player: string): Promise<void> {
    const { last, open } = await this.#resultsOf(player);
    const index = this.#shownIn(player, last, open);
    this.#show(player, last, open);
    if (!open && index < last) await this.#getReadyToMoveOn.execute(await this.#moveOnBy(player));
  }

  async titlesOfTheGame(): Promise<TitleView[]> {
    const { results } = await this.#gameStateOf(this.#hostName());
    return (results?.titles ?? []).map(({ title, winners }) => ({
      title: TITLE_NAMES[title],
      winners: winners.map(({ playerIds }) => playerIds.map((id) => this.#nameOf(id))),
    }));
  }

  async startRematch(player: string): Promise<void> {
    await this.#startRematch.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
    });
  }

  /** The room server takes the commands of a room one after another, so they arrive in some order. */
  async startRematchTogether(players: readonly string[]): Promise<void> {
    for (const player of players) await this.startRematch(player);
  }

  /** The device sends it and opens the share sheet, which tells the application it was shared. */
  async goOnTomorrow(player: string): Promise<void> {
    const { sentGameId, deadlineAt } = await this.#goOnTomorrow.execute({
      roomId: this.#currentRoomId(),
      identity: this.#playerCalled(player).identity,
      deadlineText: 'mañana a las 16:00',
    });
    this.#sendScreens.set(player, {
      ...newSendScreen(player),
      step: 'sent',
      sent: { sentGameId, deadlineAt, shared: true },
    });
    this.#sentGameId = sentGameId;
    await this.#sent(sentGameId);
    await this.#shareTheInvitation(player, sentGameId);
  }

  /** The room server takes the commands of a room one after another, so they arrive in some order. */
  async goOnTomorrowTogether(players: readonly string[]): Promise<void> {
    for (const player of players) await this.goOnTomorrow(player);
  }

  async gameForTomorrowSeenBy(viewer: string): Promise<GameForTomorrowView | undefined> {
    const sent = (await this.#gameStateOf(viewer)).gameForTomorrow?.sent;
    return sent ? { sender: sent.senderNickname, sentByThem: sent.sentByYou } : undefined;
  }

  async shareTheGameForTomorrow(player: string): Promise<boolean> {
    const sent = (await this.#gameStateOf(player)).gameForTomorrow?.sent;
    if (sent?.sentGameId !== this.#scenarioSentGameId()) return false;
    await this.#shareTheInvitation(player, sent.sentGameId);
    return (await this.#getSentGamePreview.execute(sent.sentGameId)) !== null;
  }

  async #shareTheInvitation(player: string, sentGameId: string): Promise<void> {
    await this.#recordSentGameShare.execute({
      identity: this.#playerCalled(player).identity,
      sentGameId,
      what: 'invitation',
    });
  }

  async playersAtTheEndSeenBy(viewer: string): Promise<readonly PlayerAtTheEndView[]> {
    const { players } = await this.#gameStateOf(viewer);
    return players.map(({ nickname, avatar, left }) => ({
      nickname,
      avatar: avatarText(avatar),
      left,
    }));
  }

  async lastSentGame(): Promise<SentGameKept> {
    const { settings, dilemmas } = await this.#sentGameKept(this.#lastSentGameId);
    return {
      ambience: settings.ambience,
      origins: settings.play.rounds.map(({ origin }) => origin),
      dilemmas: dilemmas.map(({ dilemmaId }) => dilemmaId),
      deadlineHours: settings.deadlineHours,
    };
  }

  async nicknameKeptFor(user: string): Promise<string | undefined> {
    const game = await this.#sentGameKept(this.#scenarioSentGameId());
    return game.memberKeptFor(this.#playerCalled(user).identity)?.nickname;
  }

  async sentGamesCountedOf(user: string): Promise<SentGamesCounted> {
    const events = await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity);
    return {
      fromRoom: events.flatMap(({ fact }) =>
        fact.kind === 'sent-game-sent' ? [fact.fromRoom === true] : [],
      ),
      invitationsShared: events.filter(
        ({ fact }) => fact.kind === 'sent-game-shared' && fact.what === 'invitation',
      ).length,
    };
  }

  /** «Volver al inicio» leaves the room, as leaving it from the menu does. */
  async goHomeFromTheEnd(player: string): Promise<void> {
    await this.leave(player);
  }

  async shareTheLeverFromTheEnd(): Promise<never> {
    throw new Error('Only the device shares TheLever: the scenario must be @screen');
  }

  /** What the device tells the room server, as thelever-shared.endpoint.ts receives it. */
  async chooseToShareTheLeverAtTheEnd(player: string): Promise<void> {
    await this.#recordAnalyticsEvent.execute({
      identity: this.#playerCalled(player).identity,
      fact: { kind: 'thelever-shared', moment: 'game-end', outcome: 'copied' },
    });
  }

  async offeredToShareTheLever(): Promise<never> {
    throw new Error('Only the device shares TheLever: the scenario must be @screen');
  }

  async openOnANewDevice(): Promise<never> {
    throw new Error('Only the device opens a link: the scenario must be @screen');
  }

  async originOfTheFirstVisit(): Promise<never> {
    throw new Error('Only the device reads the link it opened: the scenario must be @screen');
  }

  async openThePublicWebFrom(): Promise<never> {
    throw new Error('Only the browser runs the public web: the scenario must be @screen');
  }

  async playFromThePublicHome(): Promise<never> {
    throw new Error('Only the browser runs the public web: the scenario must be @screen');
  }

  /** Out of the room, or out of its game for good, the device is back at its start. */
  async homeShownTo(user: string): Promise<boolean> {
    if (!(await this.isInTheRoom(user))) return true;
    const playerId = this.#playerIdOf(user);
    const { players } = await this.#gameStateOf(this.#hostName());
    return players.some((player) => player.playerId === playerId && player.left);
  }

  async restartGame(host: string): Promise<void> {
    await this.#restartGame.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
    });
  }

  /** The menu of the game offers the host alone to restart it, while its rounds go on. */
  async canRestartGame(player: string): Promise<boolean> {
    const { stage, hostId } = await this.#gameStateOf(player);
    return stage.kind === 'rounds' && hostId === this.#playerIdOf(player);
  }

  async stageOfTheGame(): Promise<GameStage> {
    return (await this.#currentGame()).stage.kind;
  }

  async playedInTheRoom(): Promise<number[]> {
    const room = await this.#roomRepository.findById(this.#currentRoomId());
    const order = (await this.#currentGame()).dilemmas.map(({ dilemmaId }) => dilemmaId);
    return (room?.playedDilemmaIds ?? [])
      .map((dilemmaId) => order.indexOf(dilemmaId) + 1)
      .filter((position) => position > 0)
      .toSorted((a, b) => a - b);
  }

  async roundsWithoutNewDilemmasSeenBy(viewer: string): Promise<number[]> {
    const { rounds } = await this.#roomStateOf(viewer);
    return rounds.flatMap((round, index) =>
      round.origin === 'random' && round.withoutNewDilemmas ? [index + 1] : [],
    );
  }

  async openCard(player: string): Promise<CardView> {
    this.#namesOnTheCard.delete(player);
    return this.#cardOf(player);
  }

  async showNicknamesOnTheCard(player: string): Promise<CardView> {
    this.#namesOnTheCard.add(player);
    return this.#cardOf(player);
  }

  /** What the card of the player says, as the screen puts it together from their state. */
  async #cardOf(player: string): Promise<CardView> {
    const { ranking, results, dilemmas, playerId } = await this.#gameStateOf(player);
    if ((await this.#currentGame()).settings.variant === 'anonymous') {
      const divisive = results?.mostDivisiveDilemma?.dilemmaId;
      const position = dilemmas.findIndex(({ dilemmaId }) => dilemmaId === divisive);
      return {
        headline: `${dilemmas.length} dilemas`,
        titles: [],
        avatarsOf: [],
        nicknamesOf: [],
        mostDivisive: position === -1 ? null : position + 1,
      };
    }
    const mine = ranking?.find((ranked) => ranked.playerId === playerId);
    const won = (results?.titles ?? []).filter(({ winners }) =>
      winners.some(({ playerIds }) => playerIds.includes(playerId)),
    );
    const partners = won
      .filter(({ title }) => title === 'almas-gemelas')
      .flatMap(({ winners }) =>
        winners.flatMap(({ playerIds }) =>
          playerIds.includes(playerId) ? playerIds.filter((other) => other !== playerId) : [],
        ),
      );
    const others = [...new Set([...(results?.knownBestBy?.playerIds ?? []), ...partners])].map(
      (id) => this.#nameOf(id),
    );
    return {
      headline: mine ? `${mine.position}.º de ${ranking?.length ?? 0}` : '',
      titles: won.map(({ title }) => TITLE_NAMES[title]),
      avatarsOf: others,
      nicknamesOf: this.#namesOnTheCard.has(player) ? others : [],
      mostDivisive: null,
    };
  }

  // Reactions and likes

  async openAllEmojis(): Promise<void> {
    throw new Error('Only the device shows every emoji: the scenario must be @screen');
  }

  async allEmojisSeenBy(): Promise<never> {
    throw new Error('Only the device shows every emoji: the scenario must be @screen');
  }

  async react(player: string, to: string | null, emoji = '😂'): Promise<void> {
    const { round } = await this.#gameStateOf(player);
    await this.#react.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      position: round.position,
      target: to === null ? { kind: 'dilemma' } : { kind: 'vote', playerId: this.#playerIdOf(to) },
      emoji,
    });
  }

  async reactionsSeenBy(viewer: string): Promise<ReactionsView> {
    const { reveal } = await this.#gameStateOf(viewer);
    return {
      dilemma: (reveal?.dilemmaReactions ?? []).map(({ emoji, playerIds, count }) => ({
        emoji,
        by: playerIds.map((id) => this.#nameOf(id)),
        count,
      })),
      votes: (reveal?.voteReactions ?? []).map(({ playerId, aboutId, emoji }) => ({
        by: this.#nameOf(playerId),
        about: this.#nameOf(aboutId),
        emoji,
      })),
    };
  }

  async reactionsRecorded(): Promise<RecordedReaction[]> {
    const game = await this.#currentGame();
    const ids = game.dilemmas.map(({ dilemmaId }) => dilemmaId);
    return game.reactions().map(({ dilemmaId, playerId, aboutId, emoji, seal }) => ({
      by: this.#nameOf(playerId),
      about: aboutId && this.#nameOf(aboutId),
      position: ids.indexOf(dilemmaId) + 1,
      emoji,
      researchConsent: seal.researchConsentVersion !== null,
      commercialLicenceConsent: seal.commercialLicenceConsentVersion !== null,
      underEighteen: seal.underEighteen,
    }));
  }

  async like(player: string): Promise<void> {
    const { round } = await this.#gameStateOf(player);
    await this.#likeDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      position: round.position,
    });
  }

  async unlike(player: string, position?: number): Promise<void> {
    const { round } = await this.#gameStateOf(player);
    await this.#unlikeDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      position: position === undefined ? round.position : position - 1,
    });
  }

  async likeRecordedFor(player: string, position: number): Promise<RecordedLike | undefined> {
    const dilemmaId = await this.#dilemmaIdAt(position);
    const { identity } = this.#playerCalled(player);
    const like = this.#likes.likes.find(
      (kept) => kept.identity === identity && kept.dilemmaId === dilemmaId,
    );
    return (
      like && {
        researchConsent: like.seal.researchConsentVersion !== null,
        commercialLicenceConsent: like.seal.commercialLicenceConsentVersion !== null,
        underEighteen: like.seal.underEighteen,
      }
    );
  }

  async likesCountedFor(position: number): Promise<number> {
    return this.#likes.countOf(await this.#dilemmaIdAt(position));
  }

  async likedBefore(player: string, position: number): Promise<void> {
    const { identity } = this.#playerCalled(player);
    await this.#likes.like({
      identity,
      dilemmaId: await this.#dilemmaIdAt(position),
      version: await this.#versionPlayedAt(position),
      seal: await this.#sealProvider.sealFor(identity),
      at: this.#clock.now(),
    });
  }

  async timeSpentRecordedFor(position: number): Promise<number | null> {
    const spent = (await this.#currentGame()).timeSpentOn(await this.#dilemmaIdAt(position));
    return spent === null ? null : spent / 1000;
  }

  async endOfTheGameSeenBy(viewer: string) {
    const state = await this.#gameStateOf(viewer);
    const { stage, results } = state;
    if (stage.kind !== 'ended') return undefined;
    return {
      ranking: this.#rankingIn(state) ?? [],
      titles: (results?.titles ?? []).map(({ title, winners }) => ({
        title: TITLE_NAMES[title],
        winners: winners.map(({ playerIds }) => playerIds.map((id) => this.#nameOf(id))),
      })),
    };
  }

  /** The answer the room has of the player to the dilemma of the round, if any. */
  async #savedAnswerOf(player: string) {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const { answers } = await this.#gameStateOf(player);
    return answers.find((answer) => answer.dilemmaId === dilemmaId);
  }

  async aboutThemSeenBy(player: string): Promise<boolean> {
    const { personInTheGap } = await this.#roundDilemmaOf(player);
    return personInTheGap === this.#playerIdOf(player);
  }

  /** Whether the application takes a vote of the player for the dilemma of the round. */
  async canVote(player: string): Promise<boolean> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    return this.#accepts(
      () =>
        this.#answerDilemma.execute({
          roomId: this.#currentRoomId(),
          playerId: this.#playerIdOf(player),
          language: this.#languageOf(player),
          dilemmaId,
          vote: VOTE,
        }),
      PersonInTheGapVotesError,
      DecisionPhaseOverError,
      DilemmaSkippedError,
    );
  }

  async vote(player: string, option?: string): Promise<void> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const draft = {
      dilemmaId,
      vote: option ? await this.#optionSeenBy(player, dilemmaId, option) : VOTE,
      votePredictions: [],
    };
    this.#drafts.set(player, draft);
    await this.#send(player, draft);
  }

  /** As the room server sends the dilemma of the round to `viewer`. */
  async categorySeenBy(viewer: string): Promise<Category> {
    const { round, dilemmas } = await this.#gameStateOf(viewer);
    return dilemmas[round.position]!.category;
  }

  async answerStepsSeenBy(): Promise<AnswerStepsView> {
    throw new Error('Only the device shows the steps of an answer: the scenario must be @screen');
  }

  /** The screen keeps the predictions made and sends them again with the new vote. */
  async changeVote(player: string, option?: string): Promise<void> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const { answers } = await this.#gameStateOf(player);
    const previous = answers.find((answer) => answer.dilemmaId === dilemmaId);
    if (!previous?.vote) throw new Error(`The scenario changes a vote ${player} never cast`);
    const draft = {
      dilemmaId,
      vote: option ? optionIdOf(dilemmaId, option) : previous.vote === VOTE ? OTHER_VOTE : VOTE,
      votePredictions: [...previous.votePredictions],
    };
    this.#drafts.set(player, draft);
    await this.#send(player, draft);
  }

  async votesCastFor(player: string, position: number): Promise<string[]> {
    const dilemmaId = await this.#dilemmaIdAt(position);
    return (this.#votes.get(player) ?? [])
      .filter((cast) => cast.dilemmaId === dilemmaId)
      .map(({ vote }) => vote);
  }

  async curationTeamCreatesADilemma(): Promise<string> {
    const number = this.#curatedCatalog.approved.length + 1;
    this.#curatedCatalog.approved.push({
      number,
      language: 'es',
      name: `Test dilemma ${number}`,
      text: `Text of the curated dilemma ${number}`,
      options: [...SPANISH_OPTION_TEXTS],
      category: 'justice',
      minimumAge: 16,
      tags: [],
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    });
    await this.#importCatalog.execute();
    return `dlm-${number}`;
  }

  async dilemmaHasStatus(
    dilemmaId: string,
    status: 'in-catalog' | 'in-exploration',
  ): Promise<boolean> {
    const { dilemmas } = await new SearchCatalogUseCase(this.#dilemmaRepository).execute({
      dilemmaIds: [dilemmaId],
      maximumMinimumAge: 18,
      status,
      language: 'es',
      includeCompromising: false,
      size: 1,
    });
    return dilemmas.length === 1;
  }

  async catalogDilemmaNamed(
    name: string,
    {
      minimumAge = 16,
      compromising = false,
    }: { readonly minimumAge?: 16 | 18; readonly compromising?: boolean } = {},
  ): Promise<string> {
    const number = this.#curatedCatalog.approved.length + this.#curatedCatalog.discarded.length + 1;
    this.#publicNumbers.set(name, number);
    this.#curatedCatalog.approved.push({
      number,
      language: 'es',
      name,
      text: `Dilema público ${number}: ${name}`,
      options: [...SPANISH_OPTION_TEXTS],
      category: 'life-and-death',
      minimumAge,
      tags: [],
      type: 'standard',
      compromising,
      scale: 'everyday',
      fixedOrder: false,
    });
    await this.#importCatalog.execute();
    return `dlm-${number}`;
  }

  /**
   * A dilemma with all a page needs, an id of the curated catalog and its arguments reviewed, but
   * private or in exploration, so that is all that keeps it off the web. Its number is far beyond
   * those the scenario imports.
   */
  async dilemmaOutsideTheCatalogNamed(
    name: string,
    kind: 'private' | 'in-exploration',
  ): Promise<void> {
    const number = 9000 + this.#publicNumbers.size + 1;
    this.#publicNumbers.set(name, number);
    const id = `dlm-${number}`;
    await this.#dilemmaRepository.save(
      Dilemma.restore({
        id,
        publicId: `${id}-public`,
        language: 'es',
        name,
        creator: { type: 'player', identity: 'TestCreatorIdentity' },
        visibility: kind === 'private' ? 'private' : 'public',
        version: {
          number: 1,
          text: `Texto de ${name}`,
          options: SPANISH_OPTION_TEXTS.map((text, index) => ({
            id: `${id}-option-${index + 1}`,
            text,
          })),
          category: 'life-and-death',
          tags: [],
          minimumAge: 16,
          type: 'standard',
          compromising: false,
          scale: 'everyday',
          fixedOrder: false,
          status: kind === 'private' ? 'in-catalog' : 'in-exploration',
          arguments: {
            options: SPANISH_OPTION_TEXTS.map((text, index) => ({
              optionId: `${id}-option-${index + 1}`,
              for: `A favor de ${text}`,
              against: `En contra de ${text}`,
            })),
          },
        },
      }),
    );
  }

  async reviewArgumentsOf(name: string): Promise<void> {
    const index = this.#curatedCatalog.approved.findIndex((curated) => curated.name === name);
    const curated = this.#curatedCatalog.approved[index]!;
    this.#curatedCatalog.approved[index] = {
      ...curated,
      arguments: {
        context: `Contexto de ${name}`,
        options: curated.options.map((option) => ({
          for: `A favor de ${option}`,
          against: `En contra de ${option}`,
        })),
      },
    };
    await this.#importCatalog.execute();
  }

  async removeFromTheCatalog(name: string): Promise<void> {
    const index = this.#curatedCatalog.approved.findIndex((curated) => curated.name === name);
    const [removed] = this.#curatedCatalog.approved.splice(index, 1);
    this.#curatedCatalog.discarded.push(removed!.number);
    await this.#importCatalog.execute();
  }

  async generatePublicPages(): Promise<void> {
    const catalog = await new GetPublicCatalogUseCase(this.#dilemmaRepository).execute();
    this.#site = buildSite(catalog, SITE_LANGUAGES, {
      origin: SITE_ORIGIN,
      appBase: '',
      owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
      donationUrl: DONATION_URL,
    });
    await publishSite(this.#site, this.#siteFiles);
  }

  async donationLinksOn(
    which: 'home' | 'category' | { readonly dilemma: string },
  ): Promise<DonationLinks> {
    const path =
      which === 'home'
        ? '/es/'
        : which === 'category'
          ? this.#site?.pages.find(
              (page) => page.language === 'es' && page.indexable && !page.home && !page.dilemma,
            )?.path
          : this.#publicPathOf(which.dilemma);
    if (!path) throw new Error('The public web has no such page');
    const { body = '' } = await this.#answerOfThePublicWeb(path);
    // The link, as the page writes it: to the donation page of the environment.
    const link = `href="${DONATION_URL}"`;
    const footer = body.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
    const beforeTheFooter =
      body.match(/<section class="support"[\s\S]*?<\/section>\s*<\/div>\s*<\/main>/)?.[0] ?? '';
    const afterTheArguments =
      body.match(
        /class="dilemma-arguments"[\s\S]*?<p class="support-line"[^>]*>[\s\S]*?<\/p>/,
      )?.[0] ?? '';
    return {
      inTheFooter: footer.includes(link),
      beforeTheFooter: beforeTheFooter.includes(link),
      afterTheArguments: afterTheArguments.includes(link),
    };
  }

  async publicPageOf(name: string, language: string): Promise<PublicPageView | undefined> {
    const page = this.#publicPageIn(name, language);
    return page && this.#publicPageViewOf(page);
  }

  /** The page as the public web answers it, with what its document says to a chat. */
  async #publicPageViewOf(page: Page): Promise<PublicPageView> {
    return publicPageViewOf(page, (await this.#answerOfThePublicWeb(page.path)).body ?? '');
  }

  async switchLanguageOfThePublicPage(name: string, language: string): Promise<PublicPageView> {
    const path = this.#publicPageIn(name, 'es')!.alternates[language];
    const page = this.#site?.pages.find((candidate) => candidate.path === path);
    if (!page) throw new Error(`The public page of "${name}" has no version in ${language}`);
    return this.#publicPageViewOf(page);
  }

  async statusOfThePublicPageOf(name: string): Promise<number> {
    return (await this.#answerOfThePublicWeb(this.#publicPathOf(name))).status;
  }

  async sitemapIncludes(name: string): Promise<boolean> {
    const sitemap = await this.#answerOfThePublicWeb('/sitemap.xml');
    return sitemap.body?.includes(`${SITE_ORIGIN}${this.#publicPathOf(name)}<`) ?? false;
  }

  async playWithTheGroupFromThePublicPage(
    name: string,
    language: DilemmaLanguage = 'es',
  ): Promise<void> {
    // The visitor follows the link of the page, as it is written: to the dilemma, in its language.
    const page = this.#publicPageIn(name, language);
    const href = page?.main.value.match(/href="([^"]*\/new\/[^"]*)"/)?.[1];
    if (!href) throw new Error(`"${name}" has no public page in ${language} to play it from`);
    const link = new URL(href, SITE_ORIGIN);
    const appLanguage = link.searchParams.get('lang');
    this.#appLanguage = appLanguage ? LanguageDto.parse(appLanguage) : undefined;
    this.#dilemmaToPlay = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId: link.pathname.split('/').at(-1)!,
    });
  }

  async visitorWithoutAChosenLanguage(): Promise<void> {
    // The application keeps no language of the player yet: the app takes the one of the link.
  }

  async openSettings(): Promise<void> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async chooseTheLanguageOfTheApp(): Promise<void> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async languageShownTo(): Promise<DilemmaLanguage | undefined> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async settingsOfferTheAge(): Promise<boolean> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async fundingSeenInTheSettings(): Promise<FundingView> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async firstRowOfTheSettings(): Promise<{ readonly donation: boolean; readonly href?: string }> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async creditsSeenInTheSettings(): Promise<CreditsView> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async muteInTheSettings(): Promise<void> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  donationPage(): string {
    return DONATION_URL;
  }

  async languageOfTheApp(): Promise<DilemmaLanguage | undefined> {
    return this.#appLanguage;
  }

  async bannerAdBelowTheArguments(): Promise<boolean> {
    throw new Error('Only the screen shows the ads: the scenario must be @screen');
  }

  async voteFromThePublicPage(name: string): Promise<void> {
    // The visitor follows the link of the page, as it is written, to the dilemma to vote alone.
    const page = this.#publicPageIn(name, 'es');
    const href = page?.main.value.match(/href="([^"]*\/vote\/[^"]*)"/)?.[1];
    if (!href) throw new Error(`The public page of "${name}" offers no vote`);
    const link = new URL(href.replaceAll('&amp;', '&'), SITE_ORIGIN);
    // The link opens the app: on a device that never used TheLever, at its first access.
    if (this.#devices.has(VISITOR)) await this.openApp(VISITOR);
    this.#dilemmaToVote = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId: link.pathname.split('/').at(-1)!,
    });
  }

  async dilemmaReadyToVoteAlone(): Promise<string | undefined> {
    // The room server takes no vote alone before the first access is done.
    if (this.#devices.has(VISITOR) && !(await this.canUseTheApp(VISITOR))) {
      return undefined;
    }
    const preview = this.#dilemmaToVote;
    return preview && preview.options.length > 1 ? preview.name : undefined;
  }

  async dilemmaToVoteIsUnavailable(): Promise<boolean> {
    return this.#dilemmaToVoteUnavailable;
  }

  async openTheLinkOfTheDilemma(name: string, shared = false): Promise<void> {
    // The link as the app writes it, which the public web sends on: to a page of its own, or to
    // the app, where the visitor follows it.
    const answer = await this.#answerOfThePublicWeb(
      `/es/d/${await this.#publicIdOf(name)}`,
      shared ? '?ref=dilemma' : '',
    );
    const sentTo = new URL(answer.headers.Location ?? '/', SITE_ORIGIN);
    this.#visitorAt = sentTo.pathname;
    const [, publicId] = /^\/vote\/([^/]+)$/.exec(sentTo.pathname) ?? [];
    if (publicId === undefined) return;
    // The link opened the app: on a device that never used TheLever, at its first access.
    if (this.#devices.has(VISITOR)) await this.openApp(VISITOR);
    this.#dilemmaToVote = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId,
    });
  }

  async publicPageTheVisitorIsOn(): Promise<string | undefined> {
    return this.#site?.pages.find(({ path }) => path === this.#visitorAt)?.dilemma?.name;
  }

  async dilemmaOfTheLink(link: string): Promise<LinkedDilemmaView | undefined> {
    const [, publicId] = /^\/[a-z]{2}\/d\/([^/]+)$/.exec(new URL(link).pathname) ?? [];
    const dilemma = publicId && (await this.#dilemmaRepository.findByPublicId(publicId));
    if (!dilemma) return undefined;
    return {
      dilemmaId: dilemma.id,
      name: dilemma.name,
      text: readable(dilemma.text, SITE_LANGUAGES.get(dilemma.language)!),
    };
  }

  async shareTheDailyDilemma(): Promise<never> {
    throw new Error('Only the device shares a dilemma: the scenario must be @screen');
  }

  async dailyDilemmaToVoteOn(): Promise<never> {
    throw new Error('Only the device shares a dilemma: the scenario must be @screen');
  }

  async shareFromTheCatalog(): Promise<never> {
    throw new Error('Only the device shares a dilemma: the scenario must be @screen');
  }

  async offeredToShareTheDilemma(): Promise<never> {
    throw new Error('Only the device offers to share a dilemma: the scenario must be @screen');
  }

  async catalogDetailTheVisitorIsOn(): Promise<never> {
    throw new Error(
      'Only the device goes from a link to the catalog: the scenario must be @screen',
    );
  }

  async linkOfTheCardOf(): Promise<never> {
    throw new Error('Only the device shares a card: the scenario must be @screen');
  }

  async shareTheWorldResult(): Promise<never> {
    throw new Error('Only the device shares a card: the scenario must be @screen');
  }

  async offeredToShareTheWorldResult(): Promise<never> {
    throw new Error('Only the device shares a card: the scenario must be @screen');
  }

  async worldCardOfTheVisitor(): Promise<never> {
    throw new Error('Only the device shares a card: the scenario must be @screen');
  }

  /** As the preview a room starts with, for whoever opens it, with their seal. */
  async openTheLinkToPlayWithTheGroup(name: string, player?: string): Promise<void> {
    const identity = this.#introduce(player ?? VISITOR).identity;
    const { underEighteen } = await this.#sealProvider.sealFor(identity);
    this.#dilemmaToPlay = undefined;
    this.#toldOnlyForAdults = false;
    this.#dilemmaToVoteUnavailable = false;
    try {
      this.#dilemmaToPlay = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
        publicId: await this.#publicIdOf(name),
        toStartARoom: true,
        underEighteen,
      });
    } catch (error) {
      if (error instanceof DilemmaOnlyForAdultsError) this.#toldOnlyForAdults = true;
      else if (error instanceof DilemmaNotFoundError) this.#dilemmaToVoteUnavailable = true;
      else throw error;
    }
  }

  async toldTheDilemmaIsOnlyForAdults(): Promise<boolean> {
    return this.#toldOnlyForAdults;
  }

  ambienceChosenToPlayTheDilemma(): Promise<Ambience | undefined> {
    throw new Error('Only the device chooses an ambience beforehand: the scenario must be @screen');
  }

  startingDilemmaLeftOut(): Promise<boolean> {
    throw new Error(
      'Only the device shows the card of the first dilemma: the scenario must be @screen',
    );
  }

  async visitorOnANewDevice(): Promise<void> {
    await this.newDevice(VISITOR, { country: 'ES' });
  }

  async firstAccessScreenOfTheVisitor(): Promise<FirstAccessScreen> {
    return this.firstAccessScreenOf(VISITOR);
  }

  async visitorFinishesTheFirstAccess(): Promise<void> {
    await this.declareAge(VISITOR, 30);
    await this.acceptTerms(VISITOR);
    await this.giveGameConsent(VISITOR);
    await this.answerCookieConsent(VISITOR);
  }

  async voteAlone(name: string, user = VISITOR): Promise<void> {
    const publicId = await this.#publicIdOf(name);
    const { options } = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId,
    });
    const optionId = options[0]!.optionId;
    const { identity } = this.#introduce(user);
    const vote = await new VoteAloneUseCase(this.#dilemmaRepository, this.#worldResults).execute({
      identity,
      publicId,
      optionId,
    });
    await this.#contributeVote(identity, vote, 'link');
    await this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'dilemma-voted-alone' } });
    this.#visitorVote = optionId;
    this.#worldResultSeen = await new GetWorldResultUseCase(
      this.#dilemmaRepository,
      this.#worldResults,
    ).execute({
      publicId,
      optionId,
      // Even in steps of 5, the steps left over to the first options, as the screen starts it.
      prediction: options.map((option, at) => {
        const step = Math.floor(100 / options.length / 5) * 5;
        const left = (100 - step * options.length) / 5;
        return { optionId: option.optionId, share: step + (at < left ? 5 : 0) };
      }),
    });
  }

  async tryToVoteAlone(user: string, name: string): Promise<boolean> {
    const publicId = await this.#publicIdOf(name);
    const { options } = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId,
    });
    const { identity } = this.#playerCalled(user);
    try {
      await new VoteAloneUseCase(this.#dilemmaRepository, this.#worldResults).execute({
        identity,
        publicId,
        optionId: options[0]!.optionId,
      });
      await this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'dilemma-voted-alone' } });
      return true;
    } catch (error) {
      if (error instanceof AlreadyVotedError) return false;
      throw error;
    }
  }

  async visitorObjectsToProductAnalytics(): Promise<void> {
    this.#introduce(VISITOR);
    await this.objectToProductAnalytics(VISITOR);
  }

  async votesAloneCountedOfTheVisitor(): Promise<readonly Readonly<Record<string, unknown>>[]> {
    return this.factsCountedOf(VISITOR, ['dilemma-voted-alone']);
  }

  async worldAnswersOf(name: string): Promise<number> {
    // The answers counted so far, which the daily publication shows once there are enough new
    // ones: a single vote is counted at once, and published with the next ones.
    const number = this.#publicNumbers.get(name);
    return [...this.#worldResults.records().counts]
      .filter(([key]) => (JSON.parse(key) as [string])[0] === `dlm-${number}`)
      .reduce((total, [, count]) => total + count, 0);
  }

  async voteOfTheVisitorIsKept(): Promise<boolean> {
    // Nothing kept ties the identity of the visitor to the option they voted: the receipt has no
    // option, and the counts have no identity.
    const vote = this.#visitorVote;
    if (!vote) throw new Error('The visitor voted nothing alone');
    const { receipts, counts } = this.#worldResults.records();
    const visitor = this.#introduce(VISITOR).identity;
    const receiptsOfTheVisitor = receipts.filter(({ identity }) => identity === visitor);
    if (receiptsOfTheVisitor.length === 0) {
      throw new Error('The vote of the visitor was not counted');
    }
    return (
      JSON.stringify(receiptsOfTheVisitor).includes(vote) ||
      [...counts.keys()].some((key) => key.includes(visitor))
    );
  }

  async dilemmaWithWorldAnswers(name: string, answers: number): Promise<void> {
    await this.catalogDilemmaNamed(name);
    const publicId = await this.#publicIdOf(name);
    const { options } = await new GetDilemmaPreviewUseCase(this.#dilemmaRepository).execute({
      publicId,
    });
    const voteAlone = new VoteAloneUseCase(this.#dilemmaRepository, this.#worldResults);
    for (let voter = 0; voter < answers; voter += 1) {
      await voteAlone.execute({
        identity: `world-voter-${voter}`,
        publicId,
        optionId: options[voter % options.length]!.optionId,
      });
    }
    await new PublishWorldResultsUseCase(this.#worldResults).execute();
  }

  async worldResultSeen(): Promise<WorldResultView> {
    const result = this.#worldResultSeen;
    if (!result) throw new Error('The visitor saw no world result');
    return result.shown
      ? { tooFewAnswers: false, figures: result.options.map(({ percentage }) => `${percentage} %`) }
      : { tooFewAnswers: true, figures: [] };
  }

  /** The public id of the dilemma of the curated catalog with that name, in Spanish. */
  async #publicIdOf(name: string): Promise<string> {
    const number = this.#publicNumbers.get(name);
    const dilemma = number && (await this.#dilemmaRepository.findById(`dlm-${number}`));
    if (!dilemma) throw new Error(`"${name}" is not a dilemma of the curated catalog`);
    return dilemma.publicId;
  }

  async createTheRoomOfTheDilemma(chosen?: Ambience): Promise<void> {
    const preview = this.#dilemmaToPlay;
    if (!preview) throw new Error('The visitor chose no dilemma to play with the group');
    // The screen comes with Spicy for a dilemma for adults, and with nothing chosen otherwise.
    const ambience = chosen ?? (preview.minimumAge === 18 ? 'spicy' : 'classic');
    const catalog = new PublishedDilemmasCatalog(
      new GetDilemmasUseCase(this.#dilemmaRepository),
      new SearchCatalogUseCase(this.#dilemmaRepository),
      new FindCandidatesUseCase(this.#dilemmaRepository),
      new LikeableFromCatalogUseCase(this.#dilemmaRepository),
    );
    const { roomId, hostId } = await new CreateRoomUseCase(
      this.#roomRepository,
      catalog,
      new SequentialIdGenerator(),
      new SequentialRandomness(),
      this.#clock,
      this.#sealProvider,
      this.#usage,
    ).execute({
      ambience,
      hostNickname: VISITOR,
      hostIdentity: this.#introduce(VISITOR).identity,
      hostAvatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
      dilemmaLanguage: preview.language,
      firstRoundDilemmaId: preview.dilemmaId,
    });
    this.#visitorRoomId = roomId;
    this.#visitorHostId = hostId;
  }

  async roundsOfTheVisitorRoom(): Promise<RoundView[]> {
    return (await this.#stateOfTheVisitorRoom()).rounds.map(roundViewOf);
  }

  async ambienceOfTheVisitorRoom(): Promise<AmbienceOrCustom> {
    return (await this.#stateOfTheVisitorRoom()).ambience;
  }

  async #stateOfTheVisitorRoom() {
    const roomId = this.#visitorRoomId;
    const playerId = this.#visitorHostId;
    if (!roomId || !playerId) throw new Error('The visitor created no room');
    return this.#getRoomState.execute({
      roomId,
      playerId,
      language: DEFAULT_CHOICES.deviceLanguage,
    });
  }

  /** What the screen gets of the dilemma the visitor came from, before the room exists. */
  async startingDilemmaShownToTheVisitor(): Promise<string | undefined> {
    return this.#dilemmaToPlay?.name;
  }

  async firstRoundDilemmaOfTheVisitorRoom(): Promise<string | undefined> {
    const room = this.#visitorRoomId && (await this.#roomRepository.findById(this.#visitorRoomId));
    const [first] = room ? room.settings.rounds : [];
    const chosen = room
      ? room.chosenDilemmas.find(({ roundId }) => roundId === first?.id)
      : undefined;
    if (first?.origin !== 'specific' || !chosen) return undefined;
    const { dilemmaId } = chosen;
    return this.#curatedCatalog.approved.find(({ number }) => `dlm-${number}` === dilemmaId)?.name;
  }

  /** The page of the dilemma of the public web in that language, as the job generated it. */
  #publicPageIn(name: string, language: string): Page | undefined {
    const number = this.#publicNumbers.get(name);
    return this.#site?.pages.find(
      ({ dilemma }) => dilemma?.number === number && dilemma?.language === language,
    );
  }

  /** The address the page of the dilemma has in Spanish, or had before it was withdrawn. */
  #publicPathOf(name: string): string {
    const category = SITE_LANGUAGES.get('es')!.categories['life-and-death'].name;
    return dilemmaPath('es', category, name, this.#publicNumbers.get(name)!);
  }

  async #answerOfThePublicWeb(path: string, search = '') {
    const site = await publishedSite(this.#siteFiles);
    if (!site) throw new Error('The public pages were never generated');
    return respond(
      path,
      site,
      { environment: 'prod', origin: SITE_ORIGIN, languages: [...SITE_LANGUAGES.keys()] },
      '',
      search,
    );
  }

  async languageOfTheRoom(): Promise<DilemmaLanguage> {
    const room = await this.#roomRepository.findById(this.#currentRoomId());
    if (!room) throw new Error('The room of the scenario is not saved');
    return room.settings.dilemmaLanguage;
  }

  /** What the room server takes to change the settings: the language never goes through. */
  async settingsOfferALanguage(): Promise<boolean> {
    return ClientMessageDto.safeParse({
      type: 'change-settings',
      changes: { dilemmaLanguage: 'en' },
    }).success;
  }

  async roundTextSeenBy(viewer: string, round: number): Promise<string | undefined> {
    const seen = (await this.#roomStateOf(viewer)).rounds[round - 1];
    return seen?.origin === 'random' ? undefined : seen?.dilemma?.text;
  }

  async languageReadBy(player: string, position: number): Promise<DilemmaLanguage | null> {
    const dilemmaId = await this.#dilemmaIdAt(position);
    const answer = (await this.#currentGame())
      .answersOf(this.#playerIdOf(player))
      .find((candidate) => candidate.dilemmaId === dilemmaId);
    return answer?.language ? LanguageDto.parse(answer.language) : null;
  }

  usesTheAppIn(player: string, language: string): Promise<void> {
    this.#languages.set(player, language);
    return Promise.resolve();
  }

  async optionOfTheRoomCalled(position: number, text: string): Promise<string> {
    return optionIdOf(await this.#dilemmaIdAt(position), text);
  }

  async voteRecordedFor(player: string, position: number): Promise<string | undefined> {
    const { answers } = await this.#gameStateOf(player);
    const dilemmaId = await this.#dilemmaIdAt(position);
    return answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote ?? undefined;
  }

  /** Whether the application takes an answer of the player for the dilemma of the round. */
  async canAnswer(player: string): Promise<boolean> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    return this.#accepts(
      () =>
        this.#answerDilemma.execute({
          roomId: this.#currentRoomId(),
          playerId: this.#playerIdOf(player),
          language: this.#languageOf(player),
          dilemmaId,
          vote: VOTE,
        }),
      DecisionPhaseOverError,
      DilemmaSkippedError,
    );
  }

  async hasAnswered(player: string): Promise<boolean> {
    return (await this.#currentGame()).hasAnswered(this.#playerIdOf(player));
  }

  async answeredSeenBy(viewer: string, player: string): Promise<boolean | null> {
    const { players } = await this.#gameStateOf(viewer);
    const seen = players.find(({ playerId }) => playerId === this.#playerIdOf(player));
    if (!seen) throw new Error(`${viewer} does not see ${player} in the game`);
    return seen.answered;
  }

  async answeredCountSeenBy(viewer: string): Promise<number> {
    return (await this.#gameStateOf(viewer)).answeredCount;
  }

  /** Who answered travels as the progress of a player, or as whether each one answered. */
  async whoAnsweredIsSent(): Promise<boolean> {
    for (const [name, { playerId }] of this.#players) {
      if (!playerId) continue;
      if (
        this.#notifier.receivedBy(playerId).some((event) => event instanceof ProgressUpdatedEvent)
      ) {
        return true;
      }
      const { players } = await this.#gameStateOf(name);
      if (players.some(({ answered }) => answered !== null)) return true;
    }
    return false;
  }

  async isWaiting(player: string): Promise<boolean> {
    const { round } = await this.#gameStateOf(player);
    return round.phase === 'decision' && (await this.hasAnswered(player));
  }

  async timeLeftSeenBy(viewer: string): Promise<number> {
    const { round } = await this.#gameStateOf(viewer);
    return Math.round((round.endsAt.getTime() - this.#clock.now().getTime()) / 1000);
  }

  async disconnect(player: string): Promise<void> {
    const connected = this.#playerCalled(player);
    // A device in the lobby has the room open, although no step opened it.
    if (!connected.connectionId && (await this.isInTheLobby(player))) await this.reconnect(player);
    if (!connected.connectionId) {
      throw new Error(`The scenario disconnects ${player}, who is not connected`);
    }
    await this.#disconnectPlayer.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      connectionId: connected.connectionId,
    });
    connected.connectionId = undefined;
  }

  async reconnect(player: string): Promise<void> {
    const connecting = this.#playerCalled(player);
    try {
      const { playerId, connectionId } = await this.#connectPlayer.execute({
        roomId: this.#currentRoomId(),
        identity: connecting.identity,
      });
      connecting.playerId = playerId;
      connecting.connectionId = connectionId;
    } catch (error) {
      // Who was expelled while away asks the host to come back, as their device does.
      if (!(error instanceof PlayerExpelledError)) throw error;
      connecting.connectionId = undefined;
      await this.#askToComeBack(player);
    }
  }

  async tryToReconnect(player: string): Promise<boolean> {
    try {
      await this.reconnect(player);
      return true;
    } catch (error) {
      if (error instanceof RoomClosedError) return false;
      throw error;
    }
  }

  async dilemmaShownTo(player: string): Promise<number> {
    return (await this.#gameStateOf(player)).round.position + 1;
  }

  /** What `viewer` knows about the connection of `player`: the last change they received. */
  async connectionSeenBy(viewer: string, player: string): Promise<boolean | undefined> {
    const playerId = this.#playerIdOf(player);
    const changes = this.#notifier
      .receivedBy(this.#playerIdOf(viewer))
      .filter((event) => event instanceof ConnectionChangedEvent)
      .filter((event) => event.playerId === playerId);
    return changes.at(-1)?.connected;
  }

  async dilemmaTextSeenBy(player: string, position: number): Promise<string> {
    const state = await this.#gameStateOf(player);
    const dilemma = state.dilemmas[position - 1];
    if (!dilemma) throw new Error(`The game has no dilemma in position ${position}`);
    const person = state.players.find(({ playerId }) => playerId === dilemma.personInTheGap);
    return person ? dilemma.text.replaceAll(GAP_MARKER, person.nickname) : dilemma.text;
  }

  async optionsSeenBy(player: string, position: number): Promise<string[]> {
    const dilemma = (await this.#gameStateOf(player)).dilemmas[position - 1];
    if (!dilemma) throw new Error(`The game has no dilemma in position ${position}`);
    return dilemma.options.map(({ text }) => text);
  }

  async peopleInTheGap(): Promise<Map<number, string>> {
    const { dilemmas } = await this.#gameStateOf(this.#hostName());
    return new Map(
      dilemmas.flatMap(({ personInTheGap }, index) =>
        personInTheGap ? [[index + 1, this.#nameOf(personInTheGap)] as const] : [],
      ),
    );
  }

  async positionChosenBy(player: string): Promise<number> {
    const playerId = this.#playerIdOf(player);
    const index = (await this.#currentGame()).dilemmas.findIndex(
      ({ chosenBy }) => chosenBy === playerId,
    );
    if (index === -1) throw new Error(`${player} chose no dilemma of the game`);
    return index + 1;
  }

  /** The game keeps the id of the dilemma; its text stays in Dilemmas, as it was written. */
  async textKeptFor(position: number): Promise<string> {
    const game = await this.#currentGame();
    const played = game.dilemmas[position - 1];
    if (!played) throw new Error(`The game has no dilemma in position ${position}`);
    // In the language of the room, as it was written.
    const [content] = await this.#catalog.findContents([played], game.settings.dilemmaLanguage);
    return content!.text;
  }

  async answerRecordedFor(player: string, position: number): Promise<RecordedAnswer | undefined> {
    const game = await this.#currentGame();
    const dilemmaId = await this.#dilemmaIdAt(position);
    const answer = game
      .answersOf(this.#playerIdOf(player))
      .find((recorded) => recorded.dilemmaId === dilemmaId);
    if (!answer) return undefined;
    return {
      vote: answer.vote && optionTextOf(dilemmaId, answer.vote),
      votePredictions: answer.votePredictions.map((prediction) => ({
        player: this.#nameOf(prediction.playerId),
        vote: optionTextOf(dilemmaId, prediction.vote),
      })),
      optionOrder: answer.optionOrder.map((optionId) => optionTextOf(dilemmaId, optionId)),
      responseTimeSeconds: answer.responseTimeMs === null ? null : answer.responseTimeMs / 1000,
      distributionPrediction:
        answer.distributionPrediction?.map(({ optionId, share }) => ({
          option: optionTextOf(dilemmaId, optionId),
          share,
        })) ?? null,
      researchConsent: answer.seal.researchConsentVersion !== null,
      commercialLicenceConsent: answer.seal.commercialLicenceConsentVersion !== null,
      underEighteen: answer.seal.underEighteen,
    };
  }

  async didNotVoteRecordedFor(player: string): Promise<number[]> {
    const game = await this.#currentGame();
    const positions = game.dilemmas.map(({ dilemmaId }) => dilemmaId);
    return game
      .didNotVoteOf(this.#playerIdOf(player))
      .map(({ dilemmaId }) => positions.indexOf(dilemmaId) + 1);
  }

  async everythingOthersReceived(player: string): Promise<object[]> {
    const received: object[] = [];
    for (const [name, { playerId }] of this.#players) {
      if (!playerId || name === player) continue;
      received.push(...this.#notifier.receivedBy(playerId), await this.#gameStateOf(name));
    }
    return received;
  }

  async everythingPlayersSee(): Promise<object[]> {
    const seen: object[] = [];
    for (const [name, { playerId }] of this.#players) {
      if (!playerId) continue;
      seen.push(...this.#notifier.receivedBy(playerId), await this.#gameStateOf(name));
    }
    return seen;
  }

  /** The seal the player gets from now on, as the first access would leave it. */
  async declare(player: string, { underEighteen, researchConsent }: Declaration): Promise<void> {
    this.#seals.set(this.#playerCalled(player).identity, {
      gameConsentVersion: GAME_CONSENT_VERSION,
      researchConsentVersion: researchConsent ? '1' : null,
      commercialLicenceConsentVersion: null,
      underEighteen,
      objectsToAnalytics: false,
    });
  }

  async letTimePass(seconds: number): Promise<void> {
    this.#clock.advance(seconds * 1000);
  }

  /** A vote given alone goes to the consent gate, as the room server takes it. */
  async #contributeVote(
    identity: string,
    vote: VoteAloneOutput & { readonly worldPrediction?: readonly number[] | null },
    votedFrom: VoteAlone['votedFrom'],
  ): Promise<void> {
    await this.#contributeVoteAlone.execute({
      identity,
      dilemma: { id: vote.dilemmaId, version: vote.version },
      option: vote.position,
      language: vote.language,
      votedFrom,
      worldPrediction:
        vote.worldPrediction?.map((percentage, option) => ({ option, percentage })) ?? null,
    });
  }

  async deleteClosedRooms(): Promise<void> {
    await this.#deleteClosedRooms.execute();
  }

  async theNextDeletionOfARoomFails(): Promise<void> {
    this.#roomRepository.nextDeletionFails = true;
  }

  async runTheHourlyJob(): Promise<void> {
    await this.#closeSentGames.execute();
    await this.#daily.sweep();
    // The job goes on with the rest, and its next run tries the rooms again.
    await this.deleteClosedRooms().catch((error: unknown) => {
      if (!(error instanceof AggregateError)) throw error;
    });
    await this.#takeOutOfTheDataset.execute();
  }

  async playAGameInARoomThatCloses(user: string): Promise<void> {
    await this.#playGames(user, 1, { closing: true });
  }

  async dataset(): Promise<readonly ResearchEvent[]> {
    return this.#researchRecords.all.map(({ event }) => event);
  }

  async whatNames(user: string): Promise<readonly string[]> {
    const { identity, playerId, avatar } = this.#playerCalled(user);
    return [user, identity, playerId, avatar?.toString()].filter((one) => one !== undefined);
  }

  async whatOpensWhatWasPlayed(): Promise<readonly string[]> {
    return [this.#roomId, this.#gameId, this.#sentGameId].filter((one) => one !== undefined);
  }

  async consentCounts(): Promise<readonly ConsentCount[]> {
    return this.#consentCounters.counted;
  }

  async isGameDataKept(): Promise<boolean> {
    const room = await this.#roomRepository.findById(this.#currentRoomId());
    const game = this.#gameId && (await this.#gameRepository.findById(this.#gameId));
    return room !== undefined || Boolean(game);
  }

  /** The time is over, and the room server runs it out as its timer would. */
  async runOutRound(): Promise<void> {
    const endsAt = (await this.#currentGame()).round?.endsAt;
    if (!endsAt) throw new Error('The game has no round in progress');
    this.#clock.advance(Math.max(0, endsAt.getTime() - this.#clock.now().getTime()));
    await this.#runOutRound.execute({ roomId: this.#currentRoomId() });
  }

  async revealEarly(player: string): Promise<void> {
    await this.#revealEarly.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
    });
  }

  /** The room server takes the commands of a room one after another, so they arrive in some order. */
  async revealEarlyTogether(players: readonly string[]): Promise<void> {
    for (const player of players) await this.revealEarly(player);
  }

  /** The application lets any player reveal the dilemma of a round in its decision phase early. */
  async canRevealEarly(player: string): Promise<boolean> {
    return (await this.#gameStateOf(player)).round.phase === 'decision';
  }

  async revealedEarlySeenBy(viewer: string): Promise<string | null> {
    const { round } = await this.#gameStateOf(viewer);
    if (round.phase !== 'reveal' || round.revealedEarlyBy === null) return null;
    return this.#nameOf(round.revealedEarlyBy);
  }

  /** The reveal the application gives `viewer`, with only their own predictions, as the screen does. */
  async ownPredictionsSeenBy(viewer: string): Promise<{ about: string; right: boolean }[]> {
    const reveal = await this.revealSeenBy(viewer);
    const voted = new Set(
      (reveal?.votes ?? []).flatMap(({ player, vote }) => (vote === null ? [] : player)),
    );
    return (reveal?.votePredictions ?? [])
      .filter(({ player, about }) => player === viewer && voted.has(about))
      .map(({ about, right }) => ({ about, right }));
  }

  async revealSeenBy(viewer: string): Promise<RevealView | undefined> {
    const state = await this.#gameStateOf(viewer);
    const { reveal, ranking } = state;
    if (!reveal) return undefined;
    const { dilemmaId } = reveal;
    const textOf = (optionId: string) => optionTextIn(state, dilemmaId, optionId);
    return {
      position: reveal.position + 1,
      distribution:
        reveal.distribution?.map(({ optionId, count }) => ({
          option: textOf(optionId),
          count,
        })) ?? null,
      tooFewVotes: reveal.tooFewVotes,
      didNotVoteCount: reveal.didNotVoteCount,
      votes: reveal.votes.map(({ playerId, vote }) => ({
        player: this.#nameOf(playerId),
        vote: vote && textOf(vote),
      })),
      votePredictions: reveal.votePredictions.map(({ playerId, aboutId, right }) => ({
        player: this.#nameOf(playerId),
        about: this.#nameOf(aboutId),
        right,
      })),
      personInTheGap: reveal.personInTheGap && this.#nameOf(reveal.personInTheGap),
      personInTheGapHits: reveal.personInTheGapHits,
      chosenBy: reveal.chosenBy && this.#nameOf(reveal.chosenBy),
      privateDilemma: reveal.private,
      yourPrivateDilemma: reveal.createdByYou,
      showsPoints: ranking !== null,
      ownDistributionPrediction:
        reveal.yourDistributionPrediction?.map(({ optionId, share }) => ({
          option: textOf(optionId),
          share,
        })) ?? null,
      ownPoints: reveal.yourPoints,
    };
  }

  async getReadyToMoveOn(player: string): Promise<void> {
    if (await this.#goesOnAlone(player)) return;
    await this.#getReadyToMoveOn.execute(await this.#moveOnBy(player));
  }

  /**
   * All tap at once, from where each of them sees the group: the room server takes the commands of
   * a room one after another, so they arrive in some order.
   */
  async getReadyToMoveOnTogether(players: readonly string[]): Promise<void> {
    if ((await this.#gameStateOf(players[0]!)).stage.kind === 'results') {
      for (const player of players) await this.getReadyToMoveOn(player);
      return;
    }
    const moves = await Promise.all(players.map((player) => this.#moveOnBy(player)));
    for (const move of moves) await this.#getReadyToMoveOn.execute(move);
  }

  /** In the results, from the ranking, where the player is ready for it before taking everyone there. */
  async moveEveryoneOn(player: string): Promise<void> {
    const { state, open } = await this.#resultsOf(player);
    if (state.stage.kind === 'results' && !open) {
      await this.goToTheRanking(player);
      if ((await this.#resultsOf(player)).open) return;
    }
    await this.#moveOn.execute(await this.#moveOnBy(player));
  }

  async doubleTapTheWayOn(): Promise<void> {
    throw new Error('Only the device tells a double tap: the scenario must be @screen');
  }

  async letGoTooSoonOfMovingEveryoneOn(): Promise<void> {
    throw new Error('Only the device tells how long it is pressed: the scenario must be @screen');
  }

  async moveEveryoneOnWithTheKeyboard(): Promise<void> {
    throw new Error('Only the device has a keyboard: the scenario must be @screen');
  }

  /** Of the players connected and still in the game, how many are ready to move on. */
  async readyToMoveOnSeenBy(
    viewer: string,
  ): Promise<{ readonly ready: number; readonly of: number } | null> {
    const { players, readyToMoveOn } = await this.#gameStateOf(viewer);
    const present = players.filter(({ connected, left }) => connected && !left);
    const ready = present.filter(({ playerId }) => readyToMoveOn.includes(playerId)).length;
    return ready > 0 ? { ready, of: present.length } : null;
  }

  /** From the round `player` sees, or from the screen of the game results, which come after the last round. */
  async #moveOnBy(player: string) {
    const { round, stage, dilemmas } = await this.#gameStateOf(player);
    return {
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      fromPosition: stage.kind === 'results' ? dilemmas.length + (stage.step ?? 0) : round.position,
    };
  }

  /** The player who moved everyone to the round they are on or, in the results, to the screen they are on. */
  async movedOnSeenBy(viewer: string): Promise<string | null> {
    const { round, stage } = await this.#gameStateOf(viewer);
    const movedOnBy = stage.kind === 'rounds' ? round.movedOnBy : stage.movedOnBy;
    return movedOnBy && this.#nameOf(movedOnBy);
  }

  async moveOnNoticeCoversNothing(): Promise<boolean> {
    throw new Error('The scenario checks the screen: it must be @screen');
  }

  async moveOnNoticeDisappears(): Promise<boolean> {
    throw new Error('The scenario checks the screen: it must be @screen');
  }

  /** The application has no command to go back to a past round, and only gives the round in progress. */
  async canGoBack(): Promise<boolean> {
    return false;
  }

  /** The application turns down predictions without a vote: the screen offers none. */
  async canMakePredictions(player: string): Promise<boolean> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const { playersToPredict } = await this.#gameStateOf(player);
    return this.#accepts(
      () =>
        this.#answerDilemma.execute({
          roomId: this.#currentRoomId(),
          playerId: this.#playerIdOf(player),
          language: this.#languageOf(player),
          dilemmaId,
          vote: '',
          votePredictions: playersToPredict.map((playerId) => ({ playerId, vote: VOTE })),
        }),
      VoteMissingError,
    );
  }

  async predictVotes(
    player: string,
    predictions: readonly { readonly player: string; readonly vote: string }[],
  ): Promise<void> {
    const draft = await this.#draftOrPersonInTheGap(player);
    draft.votePredictions = predictions.map((prediction) => ({
      playerId: this.#playerIdOf(prediction.player),
      vote: optionIdOf(draft.dilemmaId, prediction.vote),
    }));
    await this.#send(player, draft);
  }

  async optionalToPredictFor(viewer: string, player: string): Promise<boolean> {
    const { players, playersToPredict } = await this.#gameStateOf(viewer);
    const playerId = this.#playerIdOf(player);
    const seen = players.find((candidate) => candidate.playerId === playerId);
    return playersToPredict.includes(playerId) && seen?.connected === false;
  }

  async playersToPredictBy(player: string): Promise<string[]> {
    const { playersToPredict } = await this.#gameStateOf(player);
    return playersToPredict.map((playerId) => this.#nameOf(playerId));
  }

  async pointsOf(
    player: string,
  ): Promise<{ readonly position: number; readonly points: number | null }[]> {
    const game = await this.#currentGame();
    const positions = game.dilemmas.map(({ dilemmaId }) => dilemmaId);
    return game.pointsOf(this.#playerIdOf(player)).map(({ dilemmaId, points }) => ({
      position: positions.indexOf(dilemmaId) + 1,
      points,
    }));
  }

  async report(player: string, reason: ReportReason, comment?: string): Promise<ReportedDilemma> {
    const { dilemmaId, text } = await this.#roundDilemmaOf(player);
    await this.#reportDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      dilemmaId,
      reason,
      language: this.#languageOf(player),
      ...(comment !== undefined && { comment }),
    });
    this.#toldOfReview.add(player);
    // A private dilemma is not among the test data: the issue has the text the room played.
    return DILEMMAS.some((dilemma) => dilemma.dilemmaId === dilemmaId)
      ? this.#reportedDilemma(dilemmaId)
      : { dilemmaId, text };
  }

  async canReport(player: string): Promise<boolean> {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const { reports } = await this.#gameStateOf(player);
    return !reports.some((report) => report.dilemmaId === dilemmaId);
  }

  async toldTheTeamWillReview(player: string): Promise<boolean> {
    return this.#toldOfReview.has(player);
  }

  async knowsAboutAReport(viewer: string): Promise<boolean> {
    const received = this.#notifier.receivedBy(this.#playerIdOf(viewer));
    const state = this.#gameId ? await this.#gameStateOf(viewer) : undefined;
    return (
      JSON.stringify(received).toLowerCase().includes('report') || (state?.reports.length ?? 0) > 0
    );
  }

  async reportNickname(player: string, other: string): Promise<void> {
    await this.#reportNickname.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      reportedPlayerId: this.#playerIdOf(other),
      reason: 'offensive',
    });
    this.#toldOfReview.add(player);
  }

  async syncModeration(): Promise<void> {
    await this.#moderation.sync();
  }

  async moderationIssues(): Promise<ModerationIssueView[]> {
    return this.#moderation.tracker.issues().map(({ title, body, comments, labels }) => ({
      title,
      body,
      comments,
      labels,
    }));
  }

  async storedReportComments(): Promise<string[]> {
    return this.#moderationIssues
      .all()
      .flatMap(({ dilemmaReports, nicknameReports }) => [...dilemmaReports, ...nicknameReports])
      .flatMap(({ comment }) => (comment === null ? [] : [comment]));
  }

  // My dilemmas: the private dilemmas a player creates

  /** The HTTP routes of «Mis dilemas» ask for the token of an account; a device without one is asked to sign in. */
  async tryToCreateADilemma(player: string): Promise<'form' | 'sign-in' | 'blocked'> {
    const { email, identity } = this.#introduce(player);
    if (!email) return 'sign-in';
    return (await this.#myDilemmas.getCreatorBlock.execute(identity)) ? 'blocked' : 'form';
  }

  async blockSeenBy(player: string): Promise<StatementOfReasonsView | null> {
    const { identity } = this.#playerCalled(player);
    const block = await this.#myDilemmas.getCreatorBlock.execute(identity);
    return (
      block && {
        rule: block.rule,
        facts: block.facts[this.#languageOf(player)] ?? '',
        decidedBy: 'person',
        howToAppeal: true,
      }
    );
  }

  async theFilterNowFinds(dilemmaId: string, trait: DilemmaTrait): Promise<void> {
    const dilemma = await this.#createdDilemma(dilemmaId);
    this.#dilemmaFilter.when(dilemma.text, SCRIPT_OF_THE_TESTS[trait]);
  }

  async theFilterNowFindsInTheTranslation(
    dilemmaId: string,
    language: DilemmaLanguage,
    trait: DilemmaTrait,
  ): Promise<void> {
    const translation = (await this.translationsOf(dilemmaId)).find(
      (candidate) => candidate.language === language,
    );
    if (!translation) throw new Error(`${dilemmaId} is not translated into ${language}`);
    this.#dilemmaFilter.when(translation.text, SCRIPT_OF_THE_TESTS[trait]);
  }

  /** Its page only publishes a dilemma through the sheet that says all of it. */
  async publishWarningSeenBy(player: string, dilemmaId: string): Promise<PublishWarningView> {
    const { publishable } = await this.myDilemmaSeenBy(player, dilemmaId);
    return {
      licenceInTheGame: publishable,
      openLicence: publishable,
      cannotBeWithdrawn: publishable,
    };
  }

  async publishDilemma(player: string, dilemmaId: string): Promise<PublishOutcome> {
    const { identity } = this.#playerCalled(player);
    try {
      const { status } = await this.#myDilemmas.publishDilemma.execute({
        identity,
        dilemmaId,
        readerLanguage: this.#languageOf(player),
        underEighteen: await this.#isUnderEighteen(identity),
      });
      return { published: status };
    } catch (error) {
      if (!(error instanceof DilemmaRejectedByFilterError)) throw error;
      const reasons = statementOfTheFilter(error.reasons);
      if (!reasons) throw error;
      return { published: null, reasons };
    }
  }

  async toldPublishingIsForAdults(player: string, dilemmaId: string): Promise<boolean> {
    try {
      await this.publishDilemma(player, dilemmaId);
      return false;
    } catch (error) {
      if (error instanceof PublishingOnlyForAdultsError) return true;
      throw error;
    }
  }

  async makeDilemmaPrivate(player: string, dilemmaId: string): Promise<void> {
    const { identity } = this.#playerCalled(player);
    await this.#myDilemmas.makeDilemmaPrivate.execute({ identity, dilemmaId });
  }

  /** Its question as given, and its options as the automatic translation has them. */
  async correctTranslation(
    player: string,
    dilemmaId: string,
    language: DilemmaLanguage,
    text: string,
  ): Promise<void> {
    const { identity } = this.#playerCalled(player);
    const readerLanguage = this.#languageOf(player);
    const { translations } = await this.#myDilemmas.getMyDilemma.execute({
      identity,
      dilemmaId,
      readerLanguage,
    });
    const translation = translations.find((candidate) => candidate.language === language);
    if (!translation) throw new Error(`${dilemmaId} is not translated into ${language}`);
    await this.#myDilemmas.correctTranslation.execute({
      identity,
      dilemmaId,
      language,
      text,
      options: translation.options,
      readerLanguage,
    });
  }

  async evaluateTheExploration(): Promise<void> {
    await this.#myDilemmas.evaluateExploration.execute();
  }

  async takeOutOfTheExploration(dilemmaId: string): Promise<void> {
    await leaveExploration(this.#dilemmaRepository, dilemmaId);
  }

  publicChangesWarningSeenBy(): Promise<PublicChangesWarningView | null> {
    throw new Error('Only the device warns of it: the scenario must be @screen');
  }

  keepEditing(): Promise<string> {
    throw new Error('Only the device has the form open: the scenario must be @screen');
  }

  /** A dilemma a player created, as Dilemmas keeps it. */
  async #createdDilemma(dilemmaId: string): Promise<Dilemma> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId}`);
    return dilemma;
  }

  async openThePreview(player: string, draft: DilemmaDraft = {}): Promise<DilemmaPreviewView> {
    const preview = await this.askForThePreview(player, draft);
    if ('notReviewed' in preview) {
      throw new Error(`${player} gets no preview: ${preview.notReviewed}`);
    }
    return preview;
  }

  async askForThePreview(
    player: string,
    draft: DilemmaDraft = {},
  ): Promise<DilemmaPreviewView | DilemmaNotReviewedView> {
    try {
      return await this.#openThePreview(player, this.#written(draft), {});
    } catch (error) {
      const notReviewed = notReviewedBy(error);
      if (!notReviewed) throw error;
      return notReviewed;
    }
  }

  async askedTheFilterBefore(
    player: string,
    asked: {
      readonly kind: 'previews' | 'saves';
      readonly times: number;
      readonly day: 'today' | 'yesterday';
    },
  ): Promise<void> {
    const { identity } = this.#playerCalled(player);
    const at = this.#clock.now().getTime() - (asked.day === 'yesterday' ? DAY_MS : 0);
    const day = new Date(at).toISOString().slice(0, 10);
    const kind = asked.kind === 'previews' ? 'preview' : 'save';
    for (let time = 0; time < asked.times; time += 1) {
      await this.#dailyRequests.take(identity, kind, day, Number.POSITIVE_INFINITY);
    }
  }

  async makeTheFilterUnavailable(): Promise<void> {
    this.#dilemmaFilter.unavailable();
  }

  async saveFromThePreview(player: string): Promise<SaveDilemmaOutcome> {
    const form = this.#dilemmaForms.get(player);
    if (!form) throw new Error(`${player} has no preview of a dilemma open`);
    const { identity } = this.#playerCalled(player);
    let saved;
    try {
      saved = await this.#myDilemmas.saveDilemma.execute({
        identity,
        ...(form.editing !== undefined && { dilemmaId: form.editing }),
        text: form.text,
        options: form.options,
        readerLanguage: this.#languageOf(player),
        underEighteen: await this.#isUnderEighteen(identity),
      });
    } catch (error) {
      if (error instanceof DilemmaRejectedByFilterError) {
        return {
          saved: false,
          reasons: statementOfTheFilter(error.reasons),
          adultsOnlyForAMinor: false,
          notReviewed: null,
        };
      }
      if (error instanceof AdultsOnlyDilemmaForAMinorError) {
        return { saved: false, reasons: null, adultsOnlyForAMinor: true, notReviewed: null };
      }
      const notReviewed = notReviewedBy(error);
      if (notReviewed) {
        return { saved: false, reasons: null, adultsOnlyForAMinor: false, notReviewed };
      }
      throw error;
    }
    this.#dilemmaForms.delete(player);
    // Created from a round, the lobby puts what can be played in it at once.
    if (form.round !== undefined && saved.status === 'approved' && !saved.changesInReview) {
      await this.chooseRoundDilemma(player, form.round, saved.dilemmaId);
    }
    return {
      saved: true,
      dilemmaId: saved.dilemmaId,
      status: saved.status,
      changesInReview: saved.changesInReview,
    };
  }

  async undoTheSpellingCorrection(player: string): Promise<void> {
    const form = this.#dilemmaForms.get(player);
    if (!form?.written) throw new Error(`${player} has no correction of the spelling to undo`);
    const { written, ...rest } = form;
    this.#dilemmaForms.set(player, { ...rest, ...written });
  }

  async createDilemma(player: string, draft: DilemmaDraft = {}): Promise<SaveDilemmaOutcome> {
    await this.openThePreview(player, draft);
    return this.saveFromThePreview(player);
  }

  async createDilemmaForRound(
    player: string,
    round: number,
    draft: DilemmaDraft = {},
  ): Promise<SaveDilemmaOutcome> {
    await this.previewDilemmaForRound(player, round, draft);
    return this.saveFromThePreview(player);
  }

  async previewDilemmaForRound(
    player: string,
    round: number,
    draft: DilemmaDraft = {},
  ): Promise<DilemmaPreviewView> {
    const seen = this.#roundAt((await this.#screenOf(player)).rounds, round);
    if (seen.origin === 'random' || seen.putBy === 'another') {
      throw new Error(`${player} has no way to create the dilemma of round ${round}`);
    }
    return this.#openThePreview(player, this.#written(draft), { round });
  }

  /** What the room server takes: as many options as the request of a preview does. */
  async optionsAfterAddingOne(_player: string, options: number): Promise<number> {
    const { text, options: written } = this.#written({ options: options + 1 });
    const taken = PreviewDilemmaRequestDto.safeParse({ text, options: written, language: 'es' });
    return taken.success ? options + 1 : options;
  }

  /** What the room server takes to save a dilemma: nothing that leaves out its translations. */
  async translationsCanBeTurnedOff(): Promise<boolean> {
    const { text, options } = this.#written({});
    return SaveDilemmaRequestDto.safeParse({
      text,
      options: options.map((option) => ({ text: option })),
      language: 'es',
      translate: false,
    }).success;
  }

  /** The private tab, then the public one, each with what the search of the screen finds in it. */
  async myDilemmasSeenBy(player: string, search: MyDilemmasSearch = {}): Promise<MyDilemmaView[]> {
    const listed = await this.#myDilemmas.listMyDilemmas.execute({
      identity: this.#playerCalled(player).identity,
    });
    const text = search.text?.replace(/^#/, '').toLowerCase();
    return (['private', 'public'] as const).flatMap((tab) =>
      listed
        .filter((dilemma) => dilemma.visibility === tab)
        .filter((dilemma) => !search.category || dilemma.category === search.category)
        .filter(
          (dilemma) =>
            !text ||
            dilemma.text.toLowerCase().includes(text) ||
            dilemma.tags.some((tag) => tag.toLowerCase().includes(text)),
        )
        .map(({ dilemmaId, text: question, status, changesInReview, hasGap, visibility }) => ({
          dilemmaId,
          question,
          status,
          changesInReview,
          hasGap,
          visibility,
        })),
    );
  }

  /** A tab is flagged when one of its dilemmas was rejected, which only its creator can fix. */
  async myDilemmaTabsSeenBy(player: string): Promise<MyDilemmaTabsView> {
    const mine = await this.myDilemmasSeenBy(player);
    const flagged = (tab: 'private' | 'public') =>
      mine.some(({ visibility, status }) => visibility === tab && status === 'rejected');
    return { private: flagged('private'), public: flagged('public') };
  }

  /** What the home is built from: the dilemmas of the player and whether one was rejected. */
  async homeDilemmasSeenBy(player: string): Promise<HomeDilemmasView> {
    const mine = this.#introduce(player).email ? await this.myDilemmasSeenBy(player) : [];
    return {
      mine:
        mine.length === 0
          ? null
          : {
              count: mine.length,
              needsYourReview: mine.some(({ status }) => status === 'rejected'),
            },
      create: true,
    };
  }

  /** Written public, in the general catalog, with its translations: 50 players took it there before. */
  async publishInTheCatalog(creator: string, dilemmaId: string): Promise<void> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    if (!dilemma) throw new Error(`${creator} has no dilemma ${dilemmaId}`);
    for (const member of [
      dilemma,
      ...(await this.#dilemmaRepository.findTranslationsOf(dilemmaId)),
    ]) {
      const snapshot = member.toSnapshot();
      await this.#dilemmaRepository.save(
        Dilemma.restore({
          ...snapshot,
          visibility: 'public',
          version: { ...snapshot.version, status: 'in-catalog' },
        }),
      );
    }
  }

  async playMyDilemma(player: string, dilemmaId: string): Promise<void> {
    const dilemma = await this.myDilemmaSeenBy(player, dilemmaId);
    if (!dilemma.playable) throw new Error(`The page of ${dilemmaId} offers no way to play it`);
    this.#firstDilemmaToPlay.set(player, dilemma);
  }

  async sendMyDilemma(player: string, dilemmaId: string): Promise<void> {
    const dilemma = await this.myDilemmaSeenBy(player, dilemmaId);
    if (!dilemma.playable) throw new Error(`The page of ${dilemmaId} offers no way to send it`);
    await this.#toSendFromAResult(player, ambienceToSend(dilemma), {
      dilemmaId,
      from: 'my-dilemmas',
    });
  }

  async myDilemmaSeenBy(player: string, dilemmaId: string): Promise<MyDilemmaDetailView> {
    const { identity } = this.#playerCalled(player);
    const dilemma = await this.#myDilemmas.getMyDilemma.execute({
      identity,
      dilemmaId,
      readerLanguage: this.#languageOf(player),
    });
    const [listed] = (await this.myDilemmasSeenBy(player)).filter(
      (mine) => mine.dilemmaId === dilemmaId,
    );
    return {
      dilemmaId,
      question: dilemma.text,
      status: dilemma.status,
      changesInReview: dilemma.changesInReview !== null,
      hasGap: listed?.hasGap ?? false,
      visibility: dilemma.visibility,
      version: dilemma.version,
      options: dilemma.options.map(({ text }) => text),
      category: dilemma.category,
      tags: dilemma.tags,
      language: LanguageDto.parse(dilemma.language),
      minimumAge: dilemma.minimumAge,
      compromising: dilemma.compromising,
      rejection: dilemma.rejection && {
        rule: dilemma.rejection.rule,
        facts: dilemma.rejection.facts,
        decidedBy: 'person',
        howToAppeal: true,
      },
      publishable: dilemma.canBePublished,
      games: dilemma.statistics.games,
      answers: dilemma.statistics.answers,
      topReactions: dilemma.statistics.topReactions.map(({ reaction }) => reaction),
      voteSplit: dilemma.statistics.voteSplit?.percentages ?? null,
      voteSplitByLanguage: dilemma.statistics.byLanguage.some((figures) => 'voteSplit' in figures),
      byLanguage:
        dilemma.visibility === 'public'
          ? dilemma.statistics.byLanguage.map((figures) => ({
              language: LanguageDto.parse(figures.language),
              games: figures.games,
              answers: figures.answers,
              likes: figures.likes,
              topReactions: figures.topReactions.map(({ reaction }) => reaction),
            }))
          : null,
      // As its page offers it: a private one games play, or a public one still in the catalog.
      playable:
        dilemma.visibility === 'private'
          ? dilemma.status === 'private'
          : dilemma.status === 'in-catalog' || dilemma.status === 'in-exploration',
    };
  }

  /** The form opens with the dilemma as it is, and keeps the options it does not change. */
  async editDilemma(
    player: string,
    dilemmaId: string,
    change: DilemmaDraft,
  ): Promise<DilemmaPreviewView> {
    const { identity } = this.#playerCalled(player);
    const dilemma = await this.#myDilemmas.getMyDilemma.execute({
      identity,
      dilemmaId,
      readerLanguage: this.#languageOf(player),
    });
    const current = dilemma.changesInReview ?? dilemma;
    const words = (change.traits ?? []).map((trait) => TRAIT_WORDS[trait]);
    const text = [change.question ?? current.text, ...words].join(' ');
    const options =
      change.options === undefined
        ? current.options.map(({ id, text: option }) => ({ id, text: option }))
        : current.options.map(({ id }, index) => ({ id, text: `TestChangedOption${index + 1}` }));
    return this.#openThePreview(
      player,
      { text, options: options.map(({ text: option }) => option) },
      { editing: dilemmaId, options },
    );
  }

  async discardChangesInReview(player: string, dilemmaId: string): Promise<void> {
    await this.#myDilemmas.discardDilemmaChanges.execute({
      identity: this.#playerCalled(player).identity,
      dilemmaId,
    });
  }

  async deleteDilemma(player: string, dilemmaId: string): Promise<void> {
    await this.#myDilemmas.deleteDilemma.execute({
      identity: this.#playerCalled(player).identity,
      dilemmaId,
    });
  }

  async textANewGamePlays(creator: string, dilemmaId: string): Promise<string> {
    return this.#inARoomOfTheirOwn(creator, 2, async () => {
      await this.setRounds(creator, [{ origin: 'specific' }]);
      assert(await this.chooseRoundDilemma(creator, 1, dilemmaId), 'it cannot be put');
      await this.startGame(creator);
      const [played] = (await this.#gameStateOf(creator)).dilemmas;
      if (!played) throw new Error('The game plays no dilemma');
      return played.text;
    });
  }

  async playedInGames(
    creator: string,
    dilemmaId: string,
    answers: readonly number[],
  ): Promise<void> {
    for (const count of answers) {
      await this.#inARoomOfTheirOwn(creator, Math.max(2, count - 1), async (players) => {
        await this.setRounds(creator, [{ origin: 'specific' }]);
        assert(await this.chooseRoundDilemma(creator, 1, dilemmaId), 'it cannot be put');
        await this.startGame(creator);
        for (const player of players) await this.reconnect(player);
        const { dilemmas } = await this.#gameStateOf(creator);
        const options = dilemmas[0]?.options ?? [];
        for (const [index, player] of players.slice(0, count).entries()) {
          await this.answer(player, { vote: options[index % options.length]!.text });
        }
        if (!(await this.revealSeenBy(creator))) await this.revealEarly(creator);
        await this.react(creator, null);
      });
    }
  }

  async answersToVersion(dilemmaId: string, version: number): Promise<number> {
    const { currentAnswers } = await this.#dilemmaPlays.countsOf([{ dilemmaId, version }]);
    return currentAnswers.length;
  }

  async translationsOf(dilemmaId: string): Promise<DilemmaTranslationView[]> {
    const original = await this.#dilemmaRepository.findById(dilemmaId);
    if (!original) throw new Error(`There is no dilemma ${dilemmaId}`);
    const translations = await this.#dilemmaRepository.findTranslationsOf(dilemmaId);
    return [original, ...translations].map((dilemma) => ({
      dilemmaId: dilemma.id,
      language: LanguageDto.parse(dilemma.language),
      version: dilemma.version,
      automatic: dilemma.translation === 'automatic',
      translationOf: dilemma.toSnapshot().version.translationOf?.dilemmaId ?? dilemma.id,
      text: dilemma.text,
      status: dilemma.status,
    }));
  }

  async likedBy(dilemmaId: string, count: number): Promise<void> {
    for (let like = 0; like < count; like += 1) {
      await this.#likeInAGame(`liker-${++this.#likers}`, dilemmaId);
    }
  }

  async likedByItsCreator(creator: string, dilemmaId: string): Promise<void> {
    await this.#likeInAGame(this.#playerCalled(creator).identity, dilemmaId);
  }

  async #likeInAGame(identity: string, dilemmaId: string): Promise<void> {
    const { version } = await this.#createdDilemma(dilemmaId);
    await this.#likes.like({
      identity,
      dilemmaId,
      version,
      seal: ADULT_SEAL,
      at: this.#clock.now(),
    });
  }

  async likesOf(dilemmaId: string): Promise<number> {
    const { version } = await this.#createdDilemma(dilemmaId);
    const [counts] = await this.#likes.countsOf([{ dilemmaId, version }]);
    return (counts?.game ?? 0) + (counts?.catalog ?? 0);
  }

  async likeFromCatalog(player: string, dilemmaId?: string): Promise<string> {
    const { identity } = this.#playerCalled(player);
    const liked = dilemmaId ?? (await this.#firstOfTheCatalogNotCreatedBy(identity));
    await new LikeFromCatalogUseCase(
      this.#catalog,
      this.#likes,
      this.#sealProvider,
      this.#clock,
    ).execute({ identity, dilemmaId: liked, liked: true });
    return liked;
  }

  /**
   * The first dilemma of the catalog in Spanish, the best rated first, that the identity did not
   * create and a room of Classic plays: for everyone, not compromising and without the gap.
   */
  async #firstOfTheCatalogNotCreatedBy(identity: string): Promise<string> {
    const { dilemmas } = await new ExploreCatalogUseCase(
      new InMemoryCatalogQueries(this.#dilemmaRepository, this.#playedDilemmas),
      this.#dilemmaRepository,
      this.#playedDilemmas,
    ).execute({ identity, language: 'es', underEighteen: false, order: 'best', size: 50 });
    const found = dilemmas.find(
      (row) => !row.own && row.minimumAge === 16 && !row.compromising && !row.hasGap,
    );
    if (!found) throw new Error('The catalog has no dilemma the player did not create');
    return found.dilemmaId;
  }

  async likeGivenTo(player: string, dilemmaId: string): Promise<'game' | 'catalog' | undefined> {
    const { identity } = this.#playerCalled(player);
    const likes = await this.#likes.likesOf(identity);
    return likes.find((like) => like.dilemmaId === dilemmaId)?.givenIn;
  }

  async likeInTheRevealAfterPlaying(player: string, dilemmaId: string): Promise<void> {
    await this.#inARoomOfTheirOwn(player, 2, async (players) => {
      await this.setRounds(player, [{ origin: 'specific' }]);
      assert(await this.chooseRoundDilemma(player, 1, dilemmaId), 'it cannot be put');
      await this.startGame(player);
      for (const other of players) await this.reconnect(other);
      const { dilemmas } = await this.#gameStateOf(player);
      const [first] = dilemmas[0]?.options ?? [];
      for (const other of players) await this.answer(other, { vote: first!.text });
      if (!(await this.revealSeenBy(player))) await this.revealEarly(player);
      await this.like(player);
    });
  }

  /** The first page of what the room server answers the catalog with, in Spanish. */
  async catalogSeenBy(player: string, search: CatalogSearch = {}): Promise<CatalogRowView[]> {
    const { identity } = this.#playerCalled(player);
    // What the device tells the room server as the catalog opens, as catalog.endpoints.ts receives it.
    await this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'catalog-opened' } });
    const { dilemmas } = await this.#explore(player, search);
    return dilemmas.map((row) => ({
      dilemmaId: row.dilemmaId,
      text: row.text,
      category: row.category,
      tags: row.tags,
      minimumAge: row.minimumAge,
      compromising: row.compromising,
      own: row.own,
      // As the screen offers it: «Buen dilema» on every dilemma but those of the player.
      likeable: !row.own,
    }));
  }

  async catalogSizeSeenBy(player: string, search: CatalogSearch = {}): Promise<number> {
    return (await this.#explore(player, search)).total;
  }

  async #explore(player: string, { order = 'best', text, filters = {} }: CatalogSearch) {
    const { identity, played } = this.#playerCalled(player);
    const { tone, compromising, unplayed, categories } = filters;
    return this.#exploreCatalog.execute({
      identity,
      language: 'es',
      underEighteen: await this.#isUnderEighteen(identity),
      order,
      ...(text !== undefined && { text }),
      ...(categories && { categories }),
      ...((tone ?? compromising) && {
        content: {
          age: tone ? AGE_OF_TONE[tone] : 'any',
          compromising: compromising ? COMPROMISING_OF_FILTER[compromising] : 'any',
        },
      }),
      ...(unplayed && { playedIds: played ?? [] }),
      size: CATALOG_PAGE_SIZE,
    });
  }

  catalogOnScreenOf(): Promise<CatalogOnScreen> {
    throw new Error('Only the device keeps what it shows: the scenario must be @screen');
  }

  openTheCatalogFilters(): Promise<void> {
    throw new Error('Only the device opens the filters: the scenario must be @screen');
  }

  catalogFiltersSeenBy(): Promise<CatalogFiltersView> {
    throw new Error('Only the device opens the filters: the scenario must be @screen');
  }

  removeTheCatalogFilter(): Promise<void> {
    throw new Error('Only the device keeps the filters: the scenario must be @screen');
  }

  removeTheFiltersOfTheEmptyCatalog(): Promise<void> {
    throw new Error('Only the device keeps the filters: the scenario must be @screen');
  }

  openACatalogDilemmaAndGoBack(): Promise<void> {
    throw new Error('Only the device goes back: the scenario must be @screen');
  }

  async catalogDilemmaSeenBy(player: string, dilemmaId: string): Promise<CatalogDilemmaView> {
    const dilemma = await this.#catalogDilemmaFor(player, dilemmaId);
    const { statistics } = dilemma;
    return {
      games: statistics.games,
      answers: statistics.answers,
      likes: statistics.likes,
      topReactions: statistics.topReactions.map(({ reaction }) => reaction),
      // The room server sends no vote split and no creator, so the screen has none to show.
      showsTheVotes: 'voteSplit' in statistics,
      showsTheCreator: 'creator' in dilemma || 'nickname' in dilemma,
      canVoteAlone: !dilemma.hasGap,
      illegalContentForm: ILLEGAL_CONTENT_FORM,
    };
  }

  /** Their own dilemma opens on their dilemmas, which show how it is doing in each language. */
  async howItIsDoingFromTheCatalog(player: string, dilemmaId: string): Promise<boolean> {
    const { own } = await this.#catalogDilemmaFor(player, dilemmaId);
    if (!own) return false;
    const { byLanguage } = await this.myDilemmaSeenBy(player, dilemmaId);
    return (byLanguage?.length ?? 0) > 0;
  }

  /** Kept as Game keeps what each game played, one game each. */
  async playedByOthers(dilemmaId: string, answers: readonly number[]): Promise<void> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId}`);
    const { number: version, options } = dilemma.toSnapshot().version;
    for (const [game, count] of answers.entries()) {
      this.#dilemmaPlays.keep(`played-by-others-${++this.#gamesOfOthers}`, [
        {
          dilemmaId,
          version,
          positions: Array.from({ length: count }, (_, index) => index % options.length),
          reactions: [PLAYED_REACTIONS[game % PLAYED_REACTIONS.length]!],
        },
      ]);
    }
  }

  async votedByOthers(dilemmaId: string, votes: readonly number[]): Promise<void> {
    const { version } = await this.#createdDilemma(dilemmaId);
    this.#dilemmaPlays.keep(`played-by-others-${++this.#gamesOfOthers}`, [
      {
        dilemmaId,
        version,
        positions: votes.flatMap((count, option) => Array.from({ length: count }, () => option)),
        reactions: [PLAYED_REACTIONS[0]!],
      },
    ]);
  }

  async playFromTheCatalog(player: string, dilemmaId: string): Promise<void> {
    const dilemma = await this.#catalogDilemmaFor(player, dilemmaId);
    this.#firstDilemmaToPlay.set(player, dilemma);
  }

  /** The form comes with the ambience the dilemma needs, as the screen presets it. */
  async createTheRoomWithTheFirstDilemma(player: string): Promise<RoomOfTheFirstDilemmaView> {
    const dilemma = this.#firstDilemmaToPlay.get(player);
    if (!dilemma) throw new Error(`${player} has no form to create a room with a dilemma`);
    const { identity } = this.#introduce(player);
    const adult = dilemma.minimumAge === 18;
    const { roomId } = await this.#createRoom.execute({
      ambience: dilemma.compromising
        ? adult
          ? 'spicy-no-filter'
          : 'classic-no-filter'
        : adult
          ? 'spicy'
          : 'classic',
      hostNickname: player,
      hostIdentity: identity,
      hostAvatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
      dilemmaLanguage: dilemma.language,
      firstRoundDilemmaId: dilemma.dilemmaId,
    });
    const room = await this.#roomRepository.findById(roomId);
    if (!room) throw new Error(`${player} created no room`);
    const [first] = room.settings.rounds;
    const chosen = room.chosenDilemmas.find(({ roundId }) => roundId === first?.id);
    return {
      variant: room.settings.variant,
      compromisingDilemmas: room.settings.compromisingDilemmas,
      firstDilemma: first?.origin === 'specific' ? chosen?.dilemmaId : undefined,
    };
  }

  async sendFromTheCatalog(player: string, dilemmaId: string): Promise<void> {
    const dilemma = await this.#catalogDilemmaFor(player, dilemmaId);
    await this.#toSendFromAResult(player, ambienceToSend(dilemma), {
      dilemmaId,
      from: 'catalog',
    });
  }

  async voteAloneFromTheCatalog(player: string, dilemmaId: string): Promise<boolean> {
    const { identity } = this.#introduce(player);
    const dilemma = await this.#catalogDilemmaFor(player, dilemmaId);
    if (dilemma.hasGap) return false;
    const fromCatalog = { underEighteen: await this.#isUnderEighteen(identity) };
    const optionId = dilemma.options[0]!.optionId;
    try {
      const vote = await new VoteAloneUseCase(this.#dilemmaRepository, this.#worldResults).execute({
        identity,
        publicId: dilemma.publicId,
        optionId,
        fromCatalog,
      });
      await this.#contributeVote(identity, vote, 'catalog');
      await this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'catalog-voted-alone' } });
      await new GetWorldResultUseCase(this.#dilemmaRepository, this.#worldResults).execute({
        publicId: dilemma.publicId,
        optionId,
        prediction: dilemma.options.map((option, at) => ({
          optionId: option.optionId,
          share: at === 0 ? 50 : Math.floor(50 / (dilemma.options.length - 1)),
        })),
        fromCatalog,
      });
      return true;
    } catch (error) {
      if (error instanceof DilemmaOnlyForAdultsError) return false;
      throw error;
    }
  }

  async comeBackToTheCatalogFromADilemma(): Promise<void> {
    throw new Error('Only the device knows that it goes back: the scenario must be @screen');
  }

  async reportFromTheCatalog(player: string, dilemmaId: string): Promise<ReportedDilemma> {
    const { identity } = this.#introduce(player);
    const dilemma = await this.#catalogDilemmaFor(player, dilemmaId);
    await new ReportFromCatalogUseCase(
      this.#catalog,
      new ModerationDilemmaReports(this.#moderation.receiveDilemmaReport),
      this.#clock,
    ).execute({ identity, dilemmaId, reason: 'confusing', language: dilemma.language });
    this.#toldOfReview.add(player);
    return { dilemmaId, text: dilemma.text };
  }

  catalogAdsSeenBy(): Promise<{ readonly rows: number; readonly adsAfter: readonly number[] }> {
    throw new Error('Only the device shows ads: the scenario must be @screen');
  }

  /** The detail of the dilemma, as the room server answers it to `player`. */
  async #catalogDilemmaFor(player: string, dilemmaId: string) {
    const { identity } = this.#introduce(player);
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId}`);
    return new GetCatalogDilemmaUseCase(
      this.#dilemmaRepository,
      this.#playedDilemmas,
      this.#worldResults,
    ).execute({
      publicId: dilemma.publicId,
      identity,
      underEighteen: await this.#isUnderEighteen(identity),
    });
  }

  async keptForTheReport(dilemmaId: string): Promise<boolean> {
    return (await this.#moderationCatalog.textOf(dilemmaId)) !== null;
  }

  async isLinkedToAPlayer(dilemmaId: string): Promise<boolean> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    if (!dilemma) throw new Error(`No dilemma ${dilemmaId}`);
    return dilemma.creator.type === 'player';
  }

  async isWithdrawn(dilemmaId: string): Promise<boolean> {
    return (await this.#dilemmaRepository.findById(dilemmaId))?.status === 'withdrawn';
  }

  previewNotesSeenBy(): Promise<PreviewNotesView> {
    throw new Error('Only the device shows the preview: the scenario must be @screen');
  }

  changesMarkedInThePreview(): Promise<ClassificationPart[]> {
    throw new Error('Only the device marks the changes: the scenario must be @screen');
  }

  openToEdit(): Promise<void> {
    throw new Error('Only the device has the form open: the scenario must be @screen');
  }

  writeTheQuestion(): Promise<void> {
    throw new Error('Only the device has the form open: the scenario must be @screen');
  }

  canGoOnToThePreview(): Promise<boolean> {
    throw new Error('Only the device has the form open: the scenario must be @screen');
  }

  askedToDiscardTheChanges(): Promise<boolean> {
    throw new Error('Only the device asks to discard the changes: the scenario must be @screen');
  }

  openRoundPicker(): Promise<void> {
    throw new Error('Only the device has the picker open: the scenario must be @screen');
  }

  pickerTabSeenBy(): Promise<'catalog' | 'mine'> {
    throw new Error('Only the device has the picker open: the scenario must be @screen');
  }

  mineTabAsksToSignIn(): Promise<boolean> {
    throw new Error('Only the device has the picker open: the scenario must be @screen');
  }

  homeShowsMyDilemmas(): Promise<boolean> {
    throw new Error('Only the device shows the home: the scenario must be @screen');
  }

  /** The reveal offers to share any dilemma but a private one, which only its creator shares. */
  async offeredToShareTheResult(viewer: string): Promise<boolean> {
    const { reveal } = await this.#gameStateOf(viewer);
    if (!reveal) return false;
    return !reveal.private || reveal.createdByYou;
  }

  async emptyRound(host: string, round: number): Promise<boolean> {
    const state = await this.#screenOf(host);
    const seen = this.#roundAt(state.rounds, round);
    if (state.hostId !== state.playerId || seen.origin === 'random' || seen.putBy !== 'another') {
      return false;
    }
    return this.#accepts(() => this.#clearRound(host, seen.roundId), ...ROUND_REFUSALS);
  }

  async roundTakenToldTo(player: string): Promise<number | undefined> {
    return this.#roundTakenTold.get(player);
  }

  /** What the room server takes to change the settings: the rounds never go through. */
  async settingsOfferRounds(): Promise<boolean> {
    return ClientMessageDto.safeParse({
      type: 'change-settings',
      changes: { rounds: [{ origin: 'random', categories: null }] },
    }).success;
  }

  /** The picker searches the dilemmas of the player that can be played in the room. */
  async ownDilemmasToChoose(player: string): Promise<string[]> {
    const { dilemmas } = await this.#searchDilemmas.execute({
      roomId: this.#currentRoomId(),
      identity: this.#playerCalled(player).identity,
      mine: true,
    });
    return dilemmas.map(({ dilemmaId }) => dilemmaId);
  }

  /** What the player writes for a draft: test data that tells it apart, with the words of its traits. */
  #written(draft: DilemmaDraft): { readonly text: string; readonly options: readonly string[] } {
    this.#writtenDilemmas += 1;
    const words = (draft.traits ?? []).map((trait) => TRAIT_WORDS[trait]);
    const text = [
      draft.question ?? `TestQuestion${this.#writtenDilemmas}`,
      ...words,
      ...(draft.withTheGap ? [DILEMMA_GAP_MARKER] : []),
    ].join(' ');
    const options = Array.from(
      { length: draft.options ?? 2 },
      (_, index) => `TestOption${this.#writtenDilemmas}-${index + 1}`,
    );
    return { text, options };
  }

  async #openThePreview(
    player: string,
    written: { readonly text: string; readonly options: readonly string[] },
    form: {
      readonly round?: number;
      readonly editing?: string;
      readonly options?: readonly { readonly id?: string; readonly text: string }[];
    },
  ): Promise<DilemmaPreviewView> {
    const { identity } = this.#playerCalled(player);
    const preview = await this.#myDilemmas.previewDilemma.execute({
      identity,
      text: written.text,
      options: written.options,
      readerLanguage: this.#languageOf(player),
      underEighteen: await this.#isUnderEighteen(identity),
    });
    const options = form.options ?? written.options.map((text) => ({ text }));
    const { corrected } = preview;
    // What the preview shows, and saves, is the dilemma with its spelling corrected.
    const shown = corrected ?? written;
    this.#dilemmaForms.set(player, {
      text: shown.text,
      options: options.map((option, index) => ({
        ...option,
        text: shown.options[index] ?? option.text,
      })),
      ...(form.round !== undefined && { round: form.round }),
      ...(form.editing !== undefined && { editing: form.editing }),
      ...(corrected && { written: { text: written.text, options } }),
    });
    const { classification } = preview;
    return {
      question: shown.text,
      options: shown.options,
      verdict: preview.verdict,
      category: classification.category,
      tags: classification.tags,
      language: LanguageDto.parse(classification.language),
      minimumAge: classification.minimumAge,
      compromising: classification.compromising,
      // The request of a preview takes only what the player writes.
      classificationEditable: PreviewDilemmaRequestDto.safeParse({
        text: written.text,
        options: written.options,
        language: 'es',
        category: 'loyalty',
      }).success,
      onlyInRooms: [
        ...(classification.minimumAge === 18 ? (['with adults-only dilemmas'] as const) : []),
        ...(classification.compromising ? (['that accept compromising dilemmas'] as const) : []),
      ],
      adultsOnlyForAMinor: preview.adultsOnlyForAMinor,
      offersTheGap: preview.reasons.some(
        ({ rule, named }) => rule === 'identifiable-real-person' && named !== undefined,
      ),
      // A private dilemma is never published: there is no licence to warn about.
      licenceWarning: false,
      reasons: preview.verdict === 'approved' ? null : statementOfTheFilter(preview.reasons),
      spellingCorrected: corrected !== null,
    };
  }

  async #isUnderEighteen(identity: string): Promise<boolean> {
    return (await this.#sealProvider.sealFor(identity)).underEighteen;
  }

  /**
   * A room of `creator` apart from the room of the scenario, with that many others who join it, for
   * what the command does there; the room the scenario is in stays the one the driver speaks of.
   */
  async #inARoomOfTheirOwn<T>(
    creator: string,
    others: number,
    command: (players: readonly string[]) => Promise<T>,
  ): Promise<T> {
    const device = this.#introduce(creator);
    const scenario = { roomId: this.#roomId, gameId: this.#gameId, host: this.#host };
    const { playerId, roomId, screen, connectionId } = device;
    try {
      const players = [creator];
      await this.createRoom(creator);
      for (let other = 0; other < others; other += 1) {
        const guest = `Guest ${++this.#guests}`;
        await this.joinRoom(guest);
        players.push(guest);
      }
      return await command(players);
    } finally {
      ({ roomId: this.#roomId, gameId: this.#gameId, host: this.#host } = scenario);
      Object.assign(device, { playerId, roomId, screen, connectionId });
    }
  }

  async teamDecides(
    issue: { readonly dilemmaId: string } | { readonly nickname: string } | 'the last one',
    decision: 'withdraw' | 'restore' | 'keep' | 'approve' | 'reject',
    { blocksTheCreator }: { readonly blocksTheCreator: boolean } = { blocksTheCreator: false },
  ): Promise<void> {
    await this.#moderation.sync();
    const issues = this.#moderation.tracker.issues();
    const decided =
      issue === 'the last one'
        ? issues.at(-1)
        : 'dilemmaId' in issue
          ? lastUndecidedOf(issues, issue.dilemmaId)
          : await this.#issueOfNickname(issue.nickname);
    if (!decided) throw new Error('No issue of that content in the moderation repository');
    this.#moderation.tracker.decide(decided.number, {
      label: blocksTheCreator ? [decision, BLOCK_LABEL] : decision,
      comment: TEAM_REASONS,
    });
    await this.#moderation.sync();
  }

  async teamUnblocksTheCreatorOf(dilemmaId: string): Promise<void> {
    const issue = issueThatBlocks(this.#moderation.tracker.issues(), dilemmaId);
    await this.#moderation.tracker.label(issue.number, UNBLOCK_LABEL);
    await this.#moderation.sync();
  }

  /** The issue of a nickname, which has it only in the database, as the team reads it. */
  async #issueOfNickname(nickname: string): Promise<{ readonly number: number } | undefined> {
    const undecided = await this.#moderationIssues.undecidedInRepository();
    const issue = undecided.find(
      ({ content }) => content.kind === 'nickname' && content.nickname === nickname,
    );
    return issue?.number == null ? undefined : { number: issue.number };
  }

  async aCatalogDilemma(): Promise<ReportedDilemma> {
    const dilemma = DILEMMAS.find(
      ({ minimumAge, compromising, language }) =>
        minimumAge === 16 && !compromising && (language ?? 'es') === 'es',
    );
    if (!dilemma) throw new Error('The test catalog has no dilemma for every room');
    return { dilemmaId: dilemma.dilemmaId, text: dilemma.text };
  }

  async reportedByDifferentPlayers(dilemmaId: string, count: number): Promise<void> {
    const version = (await this.#dilemmaRepository.findById(dilemmaId))?.version ?? 1;
    for (let reporter = 1; reporter <= count; reporter++) {
      await this.#moderation.receiveDilemmaReport.execute({
        dilemmaId,
        version,
        reason: 'offensive',
        comment: null,
        language: 'es',
        identity: identityOf(`Reporter${reporter}`),
        reportedAt: this.#clock.now(),
      });
    }
  }

  async issuesMention(player: string): Promise<boolean> {
    const issues = JSON.stringify(this.#moderation.tracker.issues());
    return (
      issues.includes(this.#introduce(player).identity) ||
      issues.includes(`"${player}`) ||
      issues.includes(` ${player} `)
    );
  }

  async isPlayableInNewGames(dilemmaId: string): Promise<boolean> {
    const created = await this.#dilemmaRepository.findById(dilemmaId);
    if (!created || created.creator.type === 'curation-team') {
      return this.#catalog.statusOf(dilemmaId) === 'in-catalog';
    }
    const candidates = new FindCandidatesUseCase(this.#dilemmaRepository);
    for (const status of ['in-exploration', 'in-catalog'] as const) {
      const { candidates: found } = await candidates.execute({
        maximumMinimumAge: 18,
        status,
        language: created.language,
        includeCompromising: true,
        count: Number.MAX_SAFE_INTEGER,
        includeGap: true,
        excludedIds: [],
        content: ANY_CONTENT,
        playedBy: [],
      });
      if (found.some((candidate) => candidate.dilemmaId === dilemmaId)) return true;
    }
    return false;
  }

  async sendIllegalContentNotice(form: IllegalContentNoticeForm): Promise<void> {
    await this.#moderation.receiveIllegalContentNotice.execute({
      reference:
        form.dilemmaId === undefined
          ? 'Sala ABCDE, el apodo Pepe'
          : this.#moderationCatalog.linkTo(form.dilemmaId),
      explanation: 'Incita al odio contra un colectivo.',
      name: form.name ?? null,
      email: form.email ?? null,
      language: 'es',
      goodFaith: true,
      identity: identityOf('Notifier'),
    });
    this.#noticeAcknowledged = true;
  }

  async noticeAcknowledged(): Promise<boolean> {
    return this.#noticeAcknowledged;
  }

  async emailsTo(address: string): Promise<EmailView[]> {
    return this.#moderation.mailer
      .sent()
      .filter(({ to }) => to === address)
      .map(({ subject, text }) => ({ subject, text }));
  }

  async contactSeenInTheSettings(): Promise<never> {
    throw new Error('Only the device shows the settings: the scenario must be @screen');
  }

  async moderationNoticesOn(player: string): Promise<ModerationNoticeView[]> {
    const { identity } = this.#introduce(player);
    const notices = await this.#moderation.getNotices.execute(identity);
    for (const { id } of notices) {
      await this.#moderation.seeNotice.execute({ identity, noticeId: id });
    }
    return notices.map(({ subject, outcome, rule }) => ({
      about: subject.kind === 'report' ? 'report' : 'nickname',
      outcome,
      rule,
      // Every moderation notice says a person decided it and how to appeal.
      byAPerson: true,
      howToAppeal: true,
      facts: subject.kind === 'nickname' ? subject.facts.es : undefined,
    }));
  }

  async nicknameOfIn(viewer: string, player: string): Promise<string> {
    const { players } = await this.#roomStateOf(viewer);
    const seen = players.find(({ playerId }) => playerId === this.#playerIdOf(player));
    if (!seen) throw new Error(`${viewer} does not see ${player} in the room`);
    return seen.nickname;
  }

  #reportedDilemma(dilemmaId: string): ReportedDilemma {
    const dilemma = DILEMMAS.find((candidate) => candidate.dilemmaId === dilemmaId);
    if (!dilemma) throw new Error(`${dilemmaId} is not a dilemma of the tests`);
    return { dilemmaId, text: dilemma.text };
  }

  async skipReportedDilemma(player: string): Promise<void> {
    await this.#skipDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      dilemmaId: (await this.#roundDilemmaOf(player)).dilemmaId,
    });
  }

  async hostSeenBy(viewer: string): Promise<string> {
    return this.#nameOf((await this.#gameStateOf(viewer)).hostId);
  }

  async leave(player: string): Promise<void> {
    await this.#leaveRoom.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
    });
    this.#playerCalled(player).connectionId = undefined;
  }

  /** The dilemma of the round in progress, as `player` gets it. */
  async #roundDilemmaOf(player: string) {
    const { dilemmas, round } = await this.#gameStateOf(player);
    const dilemma = dilemmas[round.position];
    if (!dilemma) throw new Error('The game has no dilemma for the round in progress');
    return dilemma;
  }

  #draftOf(player: string) {
    const draft = this.#drafts.get(player);
    if (!draft) throw new Error(`The scenario has ${player} predict before voting`);
    return draft;
  }

  /** The person in the gap predicts on a screen without a vote: their draft starts with the predictions. */
  async #draftOrPersonInTheGap(player: string) {
    const { dilemmaId } = await this.#roundDilemmaOf(player);
    const draft = this.#drafts.get(player);
    if (draft?.dilemmaId === dilemmaId || !(await this.aboutThemSeenBy(player))) {
      return this.#draftOf(player);
    }
    this.#drafts.set(player, { dilemmaId, vote: null, votePredictions: [] });
    return this.#draftOf(player);
  }

  async #currentGame() {
    const game = await this.#gameRepository.findById(this.#currentGameId());
    if (!game) throw new Error('The game of the room is not saved');
    return game;
  }

  /** The name the scenario gives the player with that id. */
  #nameOf(playerId: string): string {
    const found = [...this.#players].find(([, known]) => known.playerId === playerId);
    if (!found) throw new Error(`No player of the scenario has the id ${playerId}`);
    return found[0];
  }

  async #send(
    player: string,
    draft: {
      readonly dilemmaId: string;
      readonly vote: string | null;
      readonly votePredictions: readonly VotePrediction[];
      readonly distributionPrediction?: readonly PredictedShare[];
      readonly ready?: boolean;
    },
  ): Promise<void> {
    const playerId = this.#playerIdOf(player);
    await this.#answerDilemma.execute({
      roomId: this.#currentRoomId(),
      playerId,
      language: this.#languageOf(player),
      ...draft,
    });
    const { dilemmaId, vote } = draft;
    if (vote === null) return;
    this.#votes.set(player, [...(this.#votes.get(player) ?? []), { dilemmaId, vote }]);
  }

  async #start(host: string): Promise<void> {
    const { gameId } = await this.#startGame.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
    });
    this.#gameId = gameId;
  }

  /** The option of the dilemma that `player` sees with that text, in any case, in their language. */
  async #optionSeenBy(player: string, dilemmaId: string, text: string): Promise<string> {
    const { dilemmas } = await this.#gameStateOf(player);
    const option = dilemmas
      .find((dilemma) => dilemma.dilemmaId === dilemmaId)
      ?.options.find((candidate) => candidate.text.toLowerCase() === text.toLowerCase());
    if (!option) throw new Error(`${player} sees no option "${text}" in dilemma ${dilemmaId}`);
    return option.optionId;
  }

  async #changeRounds(player: string, rounds: readonly RoundChange[]): Promise<void> {
    await this.#changeRoomRounds.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      rounds,
    });
  }

  /** The scenario counts rounds from 1, as people do. */
  #roundAt(rounds: readonly LobbyRound[], round: number): LobbyRound {
    const found = rounds[round - 1];
    if (!found) throw new Error(`The room has no round ${round}`);
    return found;
  }

  /** The device of who was expelled asks to come back, or is told it was refused for that game. */
  async #askToComeBack(player: string): Promise<void> {
    const asking = this.#playerCalled(player);
    try {
      await this.#requestToComeBack.execute({
        roomId: this.#currentRoomId(),
        identity: asking.identity,
      });
      asking.comingBack = true;
      asking.refusal = undefined;
    } catch (error) {
      if (!(error instanceof PlayerExpelledError)) throw error;
      asking.comingBack = false;
      asking.refusal = 'expelled';
    }
  }

  /** The device that waits to come back checks how it goes: let in, it opens the room. */
  async #followRequestToComeBack(player: string): Promise<void> {
    const asking = this.#playerCalled(player);
    if (!asking.comingBack) return;
    const { status } = await this.#checkRequestToComeBack.execute({
      roomId: this.#currentRoomId(),
      identity: asking.identity,
    });
    if (status === 'waiting') return;
    asking.comingBack = false;
    if (status === 'refused') asking.refusal = 'expelled';
    if (status !== 'let-in') return;
    asking.screen = undefined;
    await this.reconnect(player);
    await this.#screenOf(player);
  }

  async #expel(host: string, player: string): Promise<void> {
    await this.#expelPlayer.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(host),
      expelledPlayerId: this.#playerIdOf(player),
    });
  }

  async #codeLeadsToTheRoom(player: string): Promise<boolean> {
    const code = await this.#codeSeenBy(player);
    const roomId = this.#currentRoomId();
    if (code.length !== 5) return false;
    // Whoever follows the link or scans the QR: someone who is not in the room yet.
    const preview = await this.#getRoomPreview.execute({
      code,
      identity: identityOf('someone else'),
    });
    return preview.roomId === roomId;
  }

  /** Whether the application accepts the command; only the refusals given are what the scenario looks for. */
  async #accepts(
    command: () => Promise<unknown>,
    ...refusals: readonly (abstract new (...args: never[]) => Error)[]
  ): Promise<boolean> {
    try {
      await command();
      return true;
    } catch (error) {
      if (refusals.some((refusal) => error instanceof refusal)) return false;
      throw error;
    }
  }

  /**
   * The state of the room on the device of `player`: a device gets it on entering the room and
   * fetches it again each time it is told the lobby changed, and only then.
   */
  async #screenOf(player: string): Promise<GetRoomStateOutput> {
    const device = this.#playerCalled(player);
    const notices = this.#notifier
      .receivedBy(this.#playerIdOf(player))
      .filter((event) => event instanceof LobbyChangedEvent).length;
    if (!device.screen || notices > device.screen.notices) {
      device.screen = { state: await this.#roomStateOf(player), notices };
    }
    return device.screen.state;
  }

  /** The code of the room as `player` gets it: in the state of the game in progress, or of the lobby. */
  async #codeSeenBy(player: string): Promise<string> {
    const { code, currentGameId } = await this.#roomStateOf(player);
    if (!currentGameId) return code;
    const game = await this.#getGameState.execute({
      gameId: currentGameId,
      playerId: this.#playerIdOf(player),
      language: this.#languageOf(player),
    });
    return game.code;
  }

  async #roomStateOf(player: string): Promise<GetRoomStateOutput> {
    return this.#getRoomState.execute({
      roomId: this.#currentRoomId(),
      playerId: this.#playerIdOf(player),
      language: this.#languageOf(player),
    });
  }

  /** The state of the game as the device of `player` gets it, which keeps the game in its history. */
  async #gameStateOf(player: string) {
    const state = await this.#getGameState.execute({
      gameId: this.#currentGameId(),
      playerId: this.#playerIdOf(player),
      language: this.#languageOf(player),
    });
    if (state.history) await this.#keepInTheHistory(player, state.history);
    return state;
  }

  /**
   * The device keeps a game in its history the first time it gets it, once the rounds are over,
   * and, signed in to an account, sends it to the account too.
   */
  async #keepInTheHistory(user: string, entry: HistoryEntry): Promise<void> {
    const device = this.#playerCalled(user);
    if (device.history.has(entry.gameId)) return;
    device.history.set(entry.gameId, entry);
    if (device.email) {
      await this.#account().keepHistory.execute({ identity: device.identity, entries: [entry] });
    }
  }

  #languageOf(player: string): string {
    return this.#languages.get(player) ?? DEFAULT_CHOICES.deviceLanguage;
  }

  /** The scenario counts dilemmas from 1, as people do. */
  /** The version of the dilemma in that position the game plays. */
  async #versionPlayedAt(position: number): Promise<number> {
    const played = (await this.#currentGame()).dilemmas[position - 1];
    if (!played) throw new Error(`The game has no dilemma in position ${position}`);
    return played.version;
  }

  async #dilemmaIdAt(position: number): Promise<string> {
    const dilemmaId = (await this.dilemmasOfTheGame())[position - 1];
    if (!dilemmaId) throw new Error(`The game has no dilemma in position ${position}`);
    return dilemmaId;
  }

  #introduce(player: string): AcceptancePlayer {
    const known = this.#players.get(player);
    if (known) return known;
    const introduced: AcceptancePlayer = {
      identity: identityOf(player),
      email: undefined,
      identityBeforeSigningIn: undefined,
      history: new Map(),
      playerId: undefined,
      typedCode: undefined,
      roomId: undefined,
      preview: undefined,
      previewPlayers: [],
      avatar: undefined,
      askedForAnotherAvatar: false,
      refusal: undefined,
      comingBack: false,
      connectionId: undefined,
      screen: undefined,
      played: [],
      leavingRoomId: undefined,
    };
    this.#players.set(player, introduced);
    return introduced;
  }

  #avatarOnScreen(player: string): Avatar {
    const { avatar } = this.#playerCalled(player);
    if (!avatar) throw new Error(`${player} is on no screen that shows an avatar`);
    return avatar;
  }

  #hostName(): string {
    if (!this.#host) throw new Error('The scenario uses the room before anyone creates it');
    return this.#host;
  }

  #currentRoomId(): string {
    if (!this.#roomId) throw new Error('The scenario uses the room before anyone creates it');
    return this.#roomId;
  }

  #currentGameId(): string {
    if (!this.#gameId) throw new Error('The scenario uses the game before the decision phase');
    return this.#gameId;
  }

  #playerCalled(player: string): AcceptancePlayer {
    const known = this.#players.get(player);
    if (!known) throw new Error(`No player called "${player}" in this scenario`);
    return known;
  }

  /** A player the scenario never brought into the room is a mistake in the scenario, not in the game. */
  #playerIdOf(player: string): string {
    const { playerId } = this.#playerCalled(player);
    if (!playerId) throw new Error(`"${player}" is not in the room in this scenario`);
    return playerId;
  }

  // Sound and motion happen only on the device: their scenarios are @screen.

  async resultsScreenShownTo(): Promise<number> {
    throw new Error(
      'Only the device knows its screen of the results: the scenario must be @screen',
    );
  }

  async goForwardInTheResults(): Promise<void> {
    throw new Error(
      'Only the device knows its screen of the results: the scenario must be @screen',
    );
  }

  async goToTheFirstTitle(): Promise<void> {
    throw new Error(
      'Only the device knows its screen of the results: the scenario must be @screen',
    );
  }

  async rankingShownTo(): Promise<boolean> {
    throw new Error(
      'Only the device knows its screen of the results: the scenario must be @screen',
    );
  }

  async reviewTheSentDilemmas(): Promise<void> {
    throw new Error('Only the device knows its screen of the result: the scenario must be @screen');
  }

  async goToTheSentReveal(): Promise<void> {
    throw new Error('Only the device knows its screen of the result: the scenario must be @screen');
  }

  async goOnToTheNextSentReveal(): Promise<void> {
    throw new Error('Only the device knows its screen of the result: the scenario must be @screen');
  }

  async sentRevealShownTo(): Promise<number | undefined> {
    throw new Error('Only the device knows its screen of the result: the scenario must be @screen');
  }

  async reviewTheResults(): Promise<void> {
    throw new Error(
      'Only the device knows its screen of the results: the scenario must be @screen',
    );
  }

  async openGoneGame(): Promise<void> {
    throw new Error('Only the device opens an address: the scenario must be @screen');
  }

  async toldGameIsGone(): Promise<boolean> {
    throw new Error('Only the device opens an address: the scenario must be @screen');
  }

  async goBackToTheStart(): Promise<void> {
    throw new Error('Only the device opens an address: the scenario must be @screen');
  }

  async soundsHeardBy(): Promise<string[]> {
    throw new Error('Only the device plays sounds: the scenario must be @screen');
  }

  async vibrationsOf(): Promise<number> {
    throw new Error('Only the device vibrates: the scenario must be @screen');
  }

  async canSound(): Promise<boolean> {
    throw new Error('Only the device plays sounds: the scenario must be @screen');
  }

  async mute(): Promise<void> {
    throw new Error('Only the device can be muted: the scenario must be @screen');
  }

  async isMuted(): Promise<boolean> {
    throw new Error('Only the device can be muted: the scenario must be @screen');
  }

  async reopenApp(): Promise<void> {
    throw new Error('Only a device opens the app again: the scenario must be @screen');
  }

  reduceMotionFor(): void {
    throw new Error('Only a device reduces motion: the scenario must be @screen');
  }

  async movementsSeenBy(): Promise<string[]> {
    throw new Error('Only the device moves things: the scenario must be @screen');
  }

  async reachLastSeconds(): Promise<void> {
    throw new Error('Only the device counts the last seconds: the scenario must be @screen');
  }

  // Privacy and data

  /** What deleting the game data of an identity deletes, as privacy.ts composes it. */
  #eraseGameData(): EraseGameDataUseCase {
    return new EraseGameDataUseCase(
      this.#roomRepository,
      this.#gameRepository,
      this.#notifier,
      this.#clock,
      new SequentialRandomness(),
      this.#sentGames,
      this.#daily.leagues,
      this.#history,
    );
  }

  /** The personal data stores of every context, as the jobs of the room server go through them. */
  #personalData() {
    const issues = this.#moderationIssues;
    const notices = this.#moderation.notices;
    const eraseGameData = this.#eraseGameData();
    const stores = [
      new FirstAccessPersonalData(this.#firstAccesses),
      consentPersonalData(
        new ExportConsentDataUseCase(
          this.#acceptances,
          this.#analyticsObjections,
          this.#researchConsents,
        ),
        new EraseConsentDataUseCase(this.#analyticsObjections, this.#researchConsents, this.#clock),
      ),
      dilemmasPersonalData(
        new ExportDilemmasDataUseCase(
          this.#worldResults,
          this.#daily.dailyVotes,
          this.#daily.dailyReminders,
          this.#worldPoints,
          this.#worldNicknames,
          this.#dilemmaRepository,
          this.#blockedCreators,
        ),
        new EraseDilemmasDataUseCase(
          this.#worldResults,
          this.#daily.dailyVotes,
          this.#daily.dailyReminders,
          this.#worldPoints,
          this.#worldNicknames,
          this.#myDilemmas.deleteDilemma,
          this.#dailyRequests,
          this.#blockedCreators,
        ),
      ),
      gamePersonalData(
        new ExportLikesUseCase(this.#likes),
        eraseGameData,
        new ForgetLikesUseCase(this.#likes),
      ),
      moderationPersonalData(
        new ExportModerationDataUseCase({ issues, notices }),
        new EraseModerationDataUseCase({ issues, notices }),
      ),
      historyPersonalData(new GetHistoryUseCase(this.#history)),
      analyticsPersonalData(
        new ExportAnalyticsDataUseCase(this.#analyticsEvents),
        new EraseAnalyticsDataUseCase(this.#analyticsEvents),
      ),
      feedbackPersonalData(
        new ExportFeedbackDataUseCase(this.#feedback),
        new EraseFeedbackDataUseCase(this.#feedback),
      ),
      this.#authenticationUsers,
    ];
    const requestDeletion = new RequestDataDeletionUseCase(
      this.#dataDeletions,
      this.#dataDeletionIdGenerator,
      this.#clock,
    );
    return {
      requestDeletion,
      deletionsToErase: new DeletionsToEraseUseCase(this.#dataDeletions),
      erase: new ErasePersonalDataUseCase(
        this.#dataDeletions,
        stores,
        new GameDataOfIdentityInGame(eraseGameData),
        this.#clock,
        this.#accounts,
        datasetConsentsOfIdentity(new WithdrawDatasetConsentAgainUseCase(this.#researchConsents)),
      ),
      exportData: new ExportPersonalDataUseCase(stores, this.#accounts),
      carryOut: new CarryOutDataRequestUseCase({
        firstAccesses: this.#firstAccesses,
        identitiesOfEmail: new IdentitiesOfEmailInModeration(new SendersWithEmailUseCase(issues)),
        requestDeletion,
        exportData: new ExportPersonalDataUseCase(stores, this.#accounts),
      }),
    };
  }

  async objectToProductAnalytics(user: string): Promise<void> {
    await new ObjectToAnalyticsUseCase(
      this.#analyticsObjections,
      this.#clock,
      new AnalyticsEventsInAnalytics(new EraseAnalyticsDataUseCase(this.#analyticsEvents)),
    ).execute(this.#playerCalled(user).identity);
  }

  async analyticsEventsOf(user: string): Promise<number> {
    return (await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity)).length;
  }

  // The feedback: what the device tells the room server, as feedback.endpoints.ts receives it.

  async askedForFeedback(): Promise<boolean> {
    throw new Error('Only the device asks for feedback: the scenario must be @screen');
  }

  async feedbackNotNow(): Promise<void> {
    throw new Error('Only the device asks for feedback: the scenario must be @screen');
  }

  async askForFeedbackAtTheEndOfAGame(user: string): Promise<void> {
    await this.#recordAnalyticsEvent.execute({
      identity: this.#playerCalled(user).identity,
      fact: { kind: 'feedback-offered', moment: 'game-end' },
    });
    this.#askedForFeedbackAt.set(user, 'game-end');
  }

  async giveFeedbackWhenAsked(user: string, feedback: GivenFeedbackView): Promise<void> {
    const moment = this.#askedForFeedbackAt.get(user);
    if (!moment) throw new Error(`${user} was not asked for feedback`);
    await this.#giveFeedbackAs(user, feedback, moment);
  }

  async giveFeedbackFromSettings(user: string, feedback: GivenFeedbackView): Promise<void> {
    await this.#giveFeedbackAs(user, feedback, 'settings');
  }

  /** The room server refuses what the rules of the feedback do not take, as with a 400. */
  async sendFeedback(user: string, feedback: SentFeedbackView): Promise<void> {
    try {
      await this.#giveFeedbackAs(user, feedback, 'settings');
    } catch (error) {
      const refused = [
        RatingMissingError,
        InvalidRatingError,
        UnknownImprovementError,
        FeedbackCommentTooLongError,
      ];
      if (!refused.some((kind) => error instanceof kind)) throw error;
    }
  }

  async #giveFeedbackAs(
    user: string,
    { rating, improvements, comment }: SentFeedbackView,
    moment: FeedbackView['moment'],
  ): Promise<void> {
    await this.#giveFeedback.execute({
      identity: this.#playerCalled(user).identity,
      rating,
      improvements,
      comment,
      moment,
      language: 'es',
      ambience: null,
      webVersion: null,
    });
  }

  async feedbackKeptOf(user: string): Promise<readonly FeedbackView[]> {
    const kept = await this.#feedback.ofIdentity(this.#playerCalled(user).identity);
    return kept.map((feedback) => {
      const { rating, improvements, comment, moment } = feedback.toSnapshot();
      return { rating, improvements, comment, moment };
    });
  }

  /** What the device tells the room server, as install.endpoints.ts receives it. */
  async installFromTheEndOfTheGame(user: string): Promise<void> {
    for (const kind of ['install-offered', 'install-accepted'] as const) {
      await this.#recordAnalyticsEvent.execute({
        identity: this.#playerCalled(user).identity,
        fact: { kind, moment: 'game-end' },
      });
    }
  }

  async installOffersCountedOf(user: string): Promise<readonly ('offered' | 'accepted')[]> {
    const events = await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity);
    return events.flatMap(({ fact }) => {
      if (fact.kind === 'install-offered') return ['offered' as const];
      if (fact.kind === 'install-accepted') return ['accepted' as const];
      return [];
    });
  }

  async factsCountedOf(
    user: string,
    kinds: readonly AnalyticsEventKind[],
  ): Promise<readonly Readonly<Record<string, unknown>>[]> {
    const events = await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity);
    return events.flatMap(({ fact }) => (kinds.includes(fact.kind) ? [{ ...fact }] : []));
  }

  async feedbackOffersCountedOf(user: string): Promise<readonly FeedbackOfferMoment[]> {
    const events = await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity);
    return events.flatMap(({ fact }) => (fact.kind === 'feedback-offered' ? [fact.moment] : []));
  }

  async openAppFrom(user: string, { source, campaign, content }: VisitOriginView): Promise<void> {
    await this.#openApp(user, undefined, {
      ...(source !== null && { source }),
      ...(campaign !== null && { campaign }),
      ...(content !== null && { content }),
    });
  }

  async firstVisitOf(user: string): Promise<VisitOriginView | undefined> {
    const events = await this.#analyticsEvents.ofIdentity(this.#playerCalled(user).identity);
    const visit = events.find(({ fact }) => fact.kind === 'first-visit');
    if (visit?.fact.kind !== 'first-visit') return undefined;
    const { source, campaign, content } = visit.fact.origin;
    return { source, campaign, content };
  }

  async sendDataDeletionByEmail(user: string, withTheCode: boolean): Promise<void> {
    const identity = this.#playerCalled(user).identity;
    const code = withTheCode
      ? await new GetRequestCodeUseCase(this.#firstAccesses).execute(identity)
      : 'Please delete my data, I am the player Luis';
    this.#dataRequestOutcome = await this.#personalData().carryOut.execute({
      proof: { code: code ?? '' },
      request: 'erase',
    });
  }

  async lastRequestByEmail(): Promise<{ readonly carriedOut: boolean; readonly reply?: string }> {
    const outcome = this.#dataRequestOutcome;
    if (!outcome) throw new Error('No request by email was sent');
    return outcome.carriedOut ? { carriedOut: true } : { carriedOut: false, reply: outcome.reply };
  }

  async requestDataDeletion(user: string): Promise<void> {
    await this.#personalData().requestDeletion.execute(this.#playerCalled(user).identity);
  }

  async runTheDeletionJob(): Promise<void> {
    const { deletionsToErase, erase } = this.#personalData();
    for (const id of await deletionsToErase.execute({ again: false })) await erase.execute(id);
  }

  async chooseToWithdrawTheGameConsent(): Promise<void> {
    // The warning is the screen's: the application learns of the withdrawal when it is confirmed.
  }

  /** The screen says it as the application does it: withdrawn, no room, and the game data go. */
  async withdrawalWarningSeenBy(): Promise<{
    readonly blocksRooms: boolean;
    readonly deletesData: boolean;
  }> {
    return { blocksRooms: true, deletesData: true };
  }

  async confirmTheWithdrawal(user: string): Promise<void> {
    await new WithdrawGameConsentUseCase(
      this.#acceptances,
      this.#published,
      this.#clock,
      new GameDataInGame(
        this.#eraseGameData(),
        new ForgetDailyVotesOfUseCase(this.#daily.dailyVotes),
        new ForgetWorldRankingOfUseCase(this.#worldPoints, this.#worldNicknames),
      ),
      this.#deletionLog,
    ).execute(this.#playerCalled(user).identity);
  }

  async gameDataOf(user: string): Promise<number> {
    const { playerId, roomId } = this.#playerCalled(user);
    if (!playerId || !roomId) return 0;
    let kept = 0;
    for (const gameId of await this.#gameRepository.idsOfRoom(roomId)) {
      const game = await this.#gameRepository.findById(gameId);
      if (!game?.playerIds.includes(playerId)) continue;
      kept += game.answersOf(playerId).length;
      kept += game.reactions().filter((reaction) => reaction.playerId === playerId).length;
    }
    return kept;
  }

  async requestCodeSeenBy(user: string): Promise<{
    readonly shown: string | undefined;
    readonly kept: string | undefined;
  }> {
    const code = await new GetRequestCodeUseCase(this.#firstAccesses).execute(
      this.#playerCalled(user).identity,
    );
    return { shown: code, kept: code };
  }

  async openTheDeletion(): Promise<void> {
    throw new Error("The deletion screen is only the device's: the scenario must be @screen");
  }

  async deletionExplainedTo(): Promise<{
    readonly deleted: boolean;
    readonly kept: boolean;
    readonly nicknameAsPlayer: boolean;
  }> {
    throw new Error("The deletion screen is only the device's: the scenario must be @screen");
  }

  async signedOutAtOnce(): Promise<boolean> {
    throw new Error('Only the device signs out: the scenario must be @screen');
  }

  async openCookieChoices(): Promise<void> {
    throw new Error("The cookie manager is only the device's: the scenario must be @screen");
  }

  async cookieChoicesChangeableBy(): Promise<boolean> {
    throw new Error("The cookie manager is only the device's: the scenario must be @screen");
  }

  async personalDataOf(user: string): Promise<Readonly<Record<string, unknown>>> {
    return this.#personalData().exportData.execute(this.#playerCalled(user).identity);
  }

  /** The age that is sure: who was born in the month of today may not have turned it yet. */
  async declaredAgeOf(user: string): Promise<number | undefined> {
    const kept = await this.#firstAccesses.findByIdentity(this.#playerCalled(user).identity);
    const { birthYear, birthMonth } = kept?.toSnapshot() ?? {};
    if (birthYear == null) return undefined;
    const now = this.#clock.now();
    const turnedIt = (birthMonth ?? 12) < now.getUTCMonth() + 1;
    return now.getUTCFullYear() - birthYear - (turnedIt ? 0 : 1);
  }

  /** As a new device, in the same country: a new identity, which opens the app. */
  async deleteTheBrowserData(user: string): Promise<void> {
    const device = this.#playerCalled(user);
    const { country } = this.#deviceOf(user);
    device.identity = this.#newIdentityOf(user);
    device.email = undefined;
    device.identityBeforeSigningIn = undefined;
    device.history.clear();
    device.played = [];
    await this.newDevice(user, { country });
    await this.openApp(user);
  }

  // Accounts and the history

  /** What the room server does with the accounts, as account.ts composes it. */
  #account() {
    const issues = this.#moderationIssues;
    const notices = this.#moderation.notices;
    const consents = [
      consentsToCopy(new CopyConsentUseCase(this.#acceptances, this.#analyticsObjections)),
    ];
    const randomness = { integer: (maxExclusive: number) => randomInt(maxExclusive) };
    return {
      mergeDeviceIntoAccount: new MergeDeviceIntoAccountUseCase({
        accounts: this.#accounts,
        data: [
          followsTheAccount(
            new MergeConsentUseCase(
              this.#analyticsObjections,
              new AnalyticsEventsInAnalytics(new EraseAnalyticsDataUseCase(this.#analyticsEvents)),
              this.#researchConsents,
              this.#clock,
            ),
          ),
          followsTheAccount(
            new MergeDilemmasUseCase(
              this.#worldResults,
              this.#daily.dailyVotes,
              this.#daily.dailyReminders,
              this.#worldPoints,
              this.#worldNicknames,
            ),
          ),
          followsTheAccount(new MergeModerationUseCase({ issues, notices })),
          followsTheAccount(
            new MergeGameUseCase({
              rooms: this.#roomRepository,
              sentGames: this.#sentGames,
              leagues: this.#daily.leagues.leagues,
              likes: this.#likes,
              history: this.#history,
              eraseGameData: this.#eraseGameData(),
            }),
          ),
        ],
        identityProvider: this.#authenticationUsers,
        firstAccesses: this.#firstAccesses,
        consents,
        clock: this.#clock,
        randomness,
      }),
      signOut: new SignOutUseCase({
        firstAccesses: this.#firstAccesses,
        consents: [
          ...consents,
          consentsToCopy(
            new CopyResearchConsentUseCase(this.#researchConsents, this.#researchIdsOfTheTests),
          ),
        ],
        clock: this.#clock,
        randomness,
      }),
      keepHistory: new KeepHistoryUseCase(this.#history),
      getHistory: new GetHistoryUseCase(this.#history),
      forgottenPlayers: new ForgottenPlayersUseCase(this.#history),
    };
  }

  /** Another identity of its own for the device of `user`, as the authentication provider gives it. */
  #newIdentityOf(user: string): string {
    this.#newIdentities += 1;
    return `${identityOf(user)}-${this.#newIdentities}`;
  }

  /**
   * The authentication provider gives the email a new account, which the device signs in to as it
   * signs in to any other.
   */
  async register(user: string, email: string): Promise<void> {
    const device = this.#introduce(user);
    if (device.email) throw new Error(`${user} is already signed in to ${device.email}`);
    if (this.#emails.has(email)) throw new Error(`${email} already has an account to sign in to`);
    this.#emails.set(email, this.#newIdentityOf(user));
    await this.signIn(user, email);
  }

  /**
   * As the device does it: it takes the identity of the account and, called as the account with the
   * token it had, the room server merges it into the account; then it sends its history and keeps
   * that of the account. The app opens as the account, where the device is, and the room it is in
   * takes it back.
   */
  async signIn(user: string, email: string): Promise<void> {
    const device = this.#introduce(user);
    const account = this.#emails.get(email);
    if (!account) throw new Error(`${email} has no account to sign in to`);
    if (device.email) throw new Error(`${user} is already signed in to ${device.email}`);
    const { mergeDeviceIntoAccount, keepHistory, getHistory } = this.#account();
    const before = device.identity;
    device.identity = account;
    device.email = email;
    device.identityBeforeSigningIn = before;
    await mergeDeviceIntoAccount.execute({ device: before, account });
    await keepHistory.execute({ identity: account, entries: [...device.history.values()] });
    for (const entry of await getHistory.execute(account)) {
      if (!device.history.has(entry.gameId)) device.history.set(entry.gameId, entry);
    }
    if (this.#devices.has(user)) await this.#openApp(user, undefined, {});
    if (device.connectionId) await this.reconnect(user);
  }

  /**
   * As the device does it: it takes a new identity and forgets what is the account's; then, called
   * as the new identity with the token of the account, the room server gives it what it keeps.
   */
  async signOut(user: string): Promise<void> {
    const device = this.#playerCalled(user);
    if (!device.email) throw new Error(`${user} is signed in to no account`);
    const account = device.identity;
    device.identity = this.#newIdentityOf(user);
    device.email = undefined;
    device.history.clear();
    device.played = [];
    await this.#account().signOut.execute({ account, device: device.identity });
  }

  async signedInAs(user: string): Promise<string | undefined> {
    return this.#playerCalled(user).email;
  }

  /**
   * Each game in a room of `user`, with two others who join for it, of the fewest dilemmas, played
   * as the world plays them; the room the scenario is in stays the one the driver speaks of.
   */
  async playGames(user: string, count: number): Promise<void> {
    await this.#playGames(user, count);
  }

  /** Each game in a room of its own, which closes if the scenario asks for it. */
  async #playGames(user: string, count: number, { closing = false } = {}): Promise<void> {
    const device = this.#introduce(user);
    const scenario = { roomId: this.#roomId, gameId: this.#gameId, host: this.#host };
    const { playerId, roomId, screen, connectionId } = device;
    for (let game = 0; game < count; game += 1) {
      const players = [user, `Guest ${++this.#guests}`, `Guest ${++this.#guests}`];
      await this.createRoom(user);
      for (const guest of players.slice(1)) await this.joinRoom(guest);
      await this.startDecisionPhase(DILEMMAS_OF_A_GAME_PLAYED);
      // The device remembers the dilemmas it played, as the web does on playing them.
      const played = await this.dilemmasOfTheGame();
      device.played = [...device.played.filter((id) => !played.includes(id)), ...played];
      await this.#playToTheEnd(players);
      if (closing) for (const player of players) await this.leave(player);
    }
    ({ roomId: this.#roomId, gameId: this.#gameId, host: this.#host } = scenario);
    Object.assign(device, { playerId, roomId, screen, connectionId });
  }

  /** Everyone answers each round, the host reveals it if it has to, and all move on to the end. */
  async #playToTheEnd(players: readonly string[]): Promise<void> {
    const host = players[0]!;
    for (let moves = 0; moves < 100; moves += 1) {
      const { stage } = await this.#gameStateOf(host);
      if (stage.kind === 'ended') return;
      if (stage.kind === 'rounds') {
        for (const player of players) {
          if (!(await this.hasAnswered(player))) await this.answer(player);
        }
        if (!(await this.revealSeenBy(host))) await this.revealEarly(host);
      }
      for (const player of players) await this.getReadyToMoveOn(player);
    }
    throw new Error('The game does not reach its end');
  }

  /** The device shows the games it keeps, and asks who of them deleted their data. */
  async historySeenBy(user: string): Promise<readonly HistoryGameView[]> {
    const entries = [...this.#playerCalled(user).history.values()].sort(
      (one, other) => other.playedAt.getTime() - one.playedAt.getTime(),
    );
    const forgotten = await this.#account().forgottenPlayers.execute(
      entries.flatMap(({ ranking }) => ranking.map(({ playerId }) => playerId)),
    );
    return entries.map((entry) => historyGameViewOf(entry, new Set(forgotten)));
  }

  async historyKeptInTheAccount(user: string): Promise<readonly HistoryGameView[]> {
    const device = this.#playerCalled(user);
    if (!device.email) throw new Error(`${user} is signed in to no account`);
    const entries = await this.#account().getHistory.execute(device.identity);
    return entries.map((entry) => historyGameViewOf(entry, new Set()));
  }

  async dilemmasPlayedOnTheDevice(user: string): Promise<readonly string[]> {
    return this.#playerCalled(user).played;
  }

  async identityBeforeSigningInExists(user: string): Promise<boolean> {
    return !this.#deletedIdentities.has(this.#identityBeforeSigningInOf(user));
  }

  async personalDataBeforeSigningIn(user: string): Promise<Readonly<Record<string, unknown>>> {
    return this.#personalData().exportData.execute(this.#identityBeforeSigningInOf(user));
  }

  // Signing in on the screen: only the device goes through it.

  async openTheSignIn(): Promise<boolean> {
    throw new Error('Only the device has the ways to the sign-in: the scenario must be @screen');
  }

  async emailUseToldTo(): Promise<EmailUseView> {
    throw new Error('Only the device tells what the email is for: the scenario must be @screen');
  }

  async requestSignInLink(): Promise<void> {
    throw new Error('Only the device asks for the sign-in link: the scenario must be @screen');
  }

  async signInLinksSentTo(): Promise<number> {
    throw new Error('Only the mailbox of the email gets the links: the scenario must be @screen');
  }

  async expireTheSignInLink(): Promise<void> {
    throw new Error('Only the mailbox of the email gets the links: the scenario must be @screen');
  }

  async openTheSignInLink(): Promise<void> {
    throw new Error('Only the device opens the sign-in link: the scenario must be @screen');
  }

  async signInOutcomeSeenBy(): Promise<SignInOutcomeView | undefined> {
    throw new Error('Only the device opens the sign-in link: the scenario must be @screen');
  }

  async confirmTheEmail(): Promise<void> {
    throw new Error('Only the device opens the sign-in link: the scenario must be @screen');
  }

  async continueAfterSigningIn(): Promise<void> {
    throw new Error('Only the device goes back after signing in: the scenario must be @screen');
  }

  async requestAnotherSignInLink(): Promise<void> {
    throw new Error('Only the device asks for the sign-in link: the scenario must be @screen');
  }

  async signInWaitSeenBy(): Promise<SignInWaitView | undefined> {
    throw new Error('Only the device waits for the sign-in link: the scenario must be @screen');
  }

  async resendTheSignInLink(): Promise<void> {
    throw new Error('Only the device waits for the sign-in link: the scenario must be @screen');
  }

  async openTheHistory(): Promise<void> {
    throw new Error('Only the device opens the history: the scenario must be @screen');
  }

  async placeOf(): Promise<AppPlace | undefined> {
    throw new Error('Only the device knows where the player is: the scenario must be @screen');
  }

  #identityBeforeSigningInOf(user: string): string {
    const before = this.#playerCalled(user).identityBeforeSigningIn;
    if (!before) throw new Error(`${user} never signed in to an account`);
    return before;
  }

  // Sending a game to the group

  async openTheScreenToSend(sender: string): Promise<void> {
    const { identity } = this.#introduce(sender);
    // The room server lets nobody send a game before the first access.
    if (this.#devices.has(sender)) await this.#firstAccessGate.ensureDone(identity);
    const open = this.#sendScreens.get(sender);
    if (open && open.step !== 'sent') return;
    this.#sendScreens.set(sender, newSendScreen(sender));
  }

  async avatarToSendWith(sender: string): Promise<string> {
    return avatarText(this.#sendScreenOf(sender).avatar);
  }

  /** The screen adds the nickname if the application would send the game with it. */
  async addMember(sender: string, nickname: string): Promise<void> {
    const screen = this.#sendScreenOf(sender);
    const members = [...screen.members, nickname];
    const refusal = await this.#refusalToSend(sender, { members });
    if (refusal instanceof DuplicateNicknameError || refusal instanceof TooManyMembersError) return;
    if (refusal) throw refusal;
    screen.members = members;
  }

  async membersWrittenBy(sender: string): Promise<readonly string[]> {
    return this.#sendScreens.get(sender)?.members ?? [];
  }

  async toTheAmbienceStep(sender: string): Promise<void> {
    const screen = this.#sendScreenOf(sender);
    if (screen.members.length === 0) throw new Error(`${sender} goes on without anyone to send to`);
    screen.step = 'ambience';
  }

  /** Each ambience is locked for the reason the application would not send the game with it. */
  async ambiencesToSendWith(sender: string): Promise<readonly SendAmbienceOption[]> {
    return Promise.all(
      AMBIENCES.map(async (ambience) => {
        const refusal = await this.#refusalToSend(sender, { ambience });
        if (refusal instanceof AdultsOnlySentGameError) {
          return { ambience, lockedBecause: 'only-adults' as const };
        }
        if (refusal instanceof NotEnoughPlayersError) {
          return { ambience, lockedBecause: 'too-few-people' as const };
        }
        if (refusal) throw refusal;
        return { ambience, lockedBecause: null };
      }),
    );
  }

  async toTheSettingsToSend(sender: string, ambience: Ambience): Promise<void> {
    const screen = this.#sendScreenOf(sender);
    const refusal = await this.#refusalToSend(sender, { ambience });
    if (refusal) throw refusal;
    screen.ambience = ambience;
    screen.step = 'settings';
  }

  /** The deadline the application sends with unless told, and those it takes. */
  async deadlinesToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly offered: readonly number[] }> {
    const screen = this.#sendScreenOf(sender);
    const offered: number[] = [];
    for (const deadlineHours of DEADLINES_IN_HOURS) {
      if (!(await this.#refusalToSend(sender, { deadlineHours }))) offered.push(deadlineHours);
    }
    return { chosen: screen.deadlineHours, offered };
  }

  /** Whether the game the application would send keeps a time per dilemma. */
  async timePerDilemmaToSendWith(sender: string): Promise<boolean> {
    const game = await this.#tryToSend(sender, {});
    return 'timePerDilemmaSeconds' in game.settings.play;
  }

  /** The dilemmas the application sends unless told, and the most it takes. */
  async dilemmasToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly maximum: number }> {
    const game = await this.#tryToSend(sender, {});
    let maximum = 0;
    for (let count = 1; count <= MAXIMUM_ROUNDS; count++) {
      const rounds = Array.from({ length: count }, () => SETTINGS_TO_SEND.rounds[0]!);
      if (await this.#refusalToSend(sender, { settings: { ...SETTINGS_TO_SEND, rounds } })) break;
      maximum = count;
    }
    return { chosen: game.settings.play.rounds.length, maximum };
  }

  /** The origins of a round the application takes in a game to send. */
  async roundOriginsToSendWith(sender: string): Promise<readonly DilemmaOrigin[]> {
    const origins: DilemmaOrigin[] = [];
    // A new round as a device could send it, which the type of a sent game leaves out.
    const rounds: Readonly<Record<DilemmaOrigin, SentGameSettingsInput['rounds'][number]>> = {
      random: { origin: 'random', categories: null },
      specific: { origin: 'specific', dilemmaId: TWO_OPTION_DILEMMA_IDS[0]! },
      new: { origin: 'new' } as unknown as SentGameSettingsInput['rounds'][number],
    };
    for (const [origin, round] of Object.entries(rounds) as [
      DilemmaOrigin,
      SentGameSettingsInput['rounds'][number],
    ][]) {
      const settings = {
        ...SETTINGS_TO_SEND,
        rounds: [round, ...SETTINGS_TO_SEND.rounds.slice(1)],
      };
      if (!(await this.#refusalToSend(sender, { settings }))) origins.push(origin);
    }
    return origins;
  }

  /** How many each member predicts as the steps come, and what the application takes; none if one. */
  async predictionsToSendWith(sender: string): Promise<
    | {
        readonly chosen: SentGamePredictions;
        readonly offered: readonly SentGamePredictions[];
      }
    | undefined
  > {
    const offered: SentGamePredictions[] = [];
    for (const predictions of SENT_GAME_PREDICTIONS) {
      if (!(await this.#refusalToSend(sender, { predictions }))) offered.push(predictions);
    }
    if (offered.length < 2) return undefined;
    return { chosen: predictionsOf(this.#sendScreenOf(sender)), offered };
  }

  async chooseAnAnonymousGameToSend(sender: string): Promise<void> {
    const screen = this.#sendScreenOf(sender);
    if (screen.step !== 'settings') throw new Error(`${sender} is not on the settings`);
    screen.anonymous = true;
  }

  async anonymousToSendWith(sender: string): Promise<boolean> {
    const refusal = await this.#refusalToSend(sender, { anonymous: true });
    if (refusal instanceof NotEnoughPlayersError) return false;
    if (refusal) throw refusal;
    return true;
  }

  /** The clock of the application gets to that time today, or tomorrow if it is past it. */
  async deadlineEndsTomorrowAt(sender: string, time: string): Promise<void> {
    // The screen to send is open; the step sends with the deadline of 24 hours.
    this.#sendScreenOf(sender);
    const [hours, minutes] = time.split(':').map(Number);
    const now = this.#clock.now();
    const at = new Date(now);
    at.setUTCHours(hours!, minutes!, 0, 0);
    if (at.getTime() < now.getTime()) at.setUTCDate(at.getUTCDate() + 1);
    this.#clock.advance(at.getTime() - now.getTime());
  }

  /** Closing the share sheet is the device's: the application never learns of it. */
  async closeTheShareSheetOnSending(sender: string): Promise<void> {
    this.#sendScreenOf(sender).closesTheShareSheet = true;
  }

  async sendAGame(sender: string, setup: SentGameSetup): Promise<void> {
    await this.openTheScreenToSend(sender);
    const screen = this.#sendScreenOf(sender);
    screen.nickname = setup.sender;
    for (const nickname of setup.members.filter((member) => !screen.members.includes(member))) {
      await this.addMember(sender, nickname);
    }
    if (screen.members.join() !== setup.members.join()) {
      throw new Error(`${sender} could not write ${setup.members.join(', ')}`);
    }
    screen.ambience = setup.ambience ?? screen.ambience ?? DEFAULT_CHOICES.ambience;
    screen.deadlineHours = setup.deadlineHours ?? screen.deadlineHours;
    screen.anonymous = setup.anonymous ?? screen.anonymous;
    screen.name = setup.name ?? screen.name;
    const { identity, played } = this.#playerCalled(sender);
    const { sentGameId, deadlineAt } = await this.#sentGameCommand(() =>
      this.#sendGame.execute(this.#sendInput(identity, screen, played)),
    );
    screen.step = 'sent';
    screen.sent = { sentGameId, deadlineAt, shared: !screen.closesTheShareSheet };
    await this.#sent(sentGameId);
  }

  /** What the message says comes from what the application has of the game, and its link. */
  async invitationSharedBy(sender: string): Promise<SentGameInvitationView | undefined> {
    const sent = this.#sendScreens.get(sender)?.sent;
    if (!sent?.shared) return undefined;
    const preview = await this.#getSentGamePreview.execute(sent.sentGameId);
    if (!preview) return undefined;
    return {
      sender: preview.senderNickname,
      name: preview.name,
      closes: whenAsSaid(sent.deadlineAt, this.#clock.now()),
      adultsOnly: preview.adultsOnly,
      leadsToTheSentGame: true,
    };
  }

  /** The game the screen says was sent is one the device sent and plays as its sender. */
  async seesTheGameSent(sender: string): Promise<boolean> {
    const sent = this.#sendScreens.get(sender)?.sent;
    if (!sent) return false;
    const view = await this.#getSentGame.execute({
      identity: this.#playerCalled(sender).identity,
      sentGameId: sent.sentGameId,
      language: DEFAULT_CHOICES.deviceLanguage,
    });
    return view.you?.memberId === view.sender.memberId;
  }

  /** The link the screen shares again leads to the game it sent. */
  async canShareTheSentGameAgain(sender: string): Promise<boolean> {
    const sent = this.#sendScreens.get(sender)?.sent;
    return sent !== undefined && (await this.#getSentGamePreview.execute(sent.sentGameId)) !== null;
  }

  async tryToSendAGame(user: string): Promise<void> {
    try {
      await this.openTheScreenToSend(user);
    } catch (error) {
      if (!(error instanceof FirstAccessRequiredError)) throw error;
    }
  }

  async membersOfTheSentGame(): Promise<readonly SentMemberKept[]> {
    const game = await this.#sentGameKept(this.#lastSentGameId);
    return game.members.map(({ nickname, avatar, identity }) => ({
      nickname,
      avatar: avatarText(avatar),
      claimed: identity !== null,
    }));
  }

  async senderOfTheSentGame(): Promise<string> {
    const game = await this.#sentGameKept(this.#lastSentGameId);
    const sender = game.members.find(({ id }) => id === game.senderId);
    if (!sender) throw new Error('The sent game has no sender');
    return sender.nickname;
  }

  /**
   * From the end of the result the application shows the member, the steps open with the group of
   * that game: the member as the sender, and the others.
   */
  async chooseToSendAnother(user: string): Promise<void> {
    const view = await this.#sentGameViewOf(user);
    if (!view.you || !view.result) throw new Error(`${user} is not at the end of a sent game`);
    const { memberId } = view.you;
    const you = view.members.find((member) => member.memberId === memberId)!;
    this.#sendScreens.set(user, {
      step: 'who',
      nickname: you.nickname,
      avatar: you.avatar,
      members: view.members
        .filter((member) => member.memberId !== memberId)
        .map(({ nickname }) => nickname),
      ambience: undefined,
      deadlineHours: DEFAULT_DEADLINE_HOURS,
      anonymous: false,
      predictions: undefined,
      name: undefined,
      fromAnother: true,
      dilemma: undefined,
      closesTheShareSheet: false,
      sent: undefined,
    });
  }

  /** The steps open from the result as the screen opens them: the ambience and the dilemma set. */
  async #toSendFromAResult(
    user: string,
    ambience: Ambience | 'custom',
    dilemma: NonNullable<SendScreen['dilemma']>,
  ): Promise<void> {
    const { identity } = this.#introduce(user);
    if (this.#devices.has(user)) await this.#firstAccessGate.ensureDone(identity);
    this.#sendScreens.set(user, {
      ...newSendScreen(user),
      ambience: ambience === 'custom' ? undefined : ambience,
      dilemma,
    });
  }

  async chooseToSendTheDailyDilemma(user: string): Promise<void> {
    if (!(await this.dailyResultSeenBy(user))) throw new Error(`${user} sees no daily result`);
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    // The daily dilemma comes from the general catalog, which Dilemmas and Partida share.
    this.#catalog.add(scheduledInTheCatalog(dilemmaId));
    await this.#toSendFromAResult(user, 'classic', { dilemmaId, from: 'daily' });
  }

  async chooseToSendADilemmaOfTheGame(user: string, position: number): Promise<string> {
    const { stage, ambience, dilemmas } = await this.#gameStateOf(user);
    if (stage.kind !== 'ended') throw new Error(`${user} is not at the end of the game`);
    const dilemma = dilemmas.filter(withoutTheGap)[position - 1];
    if (!dilemma) throw new Error(`The game has no dilemma ${position}`);
    await this.#toSendFromAResult(user, ambience, { dilemmaId: dilemma.dilemmaId, from: 'room' });
    return dilemma.dilemmaId;
  }

  async chooseToSendADilemmaOfTheSentGame(user: string, position: number): Promise<string> {
    const view = await this.#sentGameViewOf(user);
    if (!view.you || !view.result) throw new Error(`${user} is not at the end of a sent game`);
    const dilemma = view.you.dilemmas.filter(withoutTheGap)[position - 1];
    if (!dilemma) throw new Error(`The sent game has no dilemma ${position}`);
    await this.#toSendFromAResult(user, view.settings.ambience, {
      dilemmaId: dilemma.dilemmaId,
      from: 'sent-game',
    });
    return dilemma.dilemmaId;
  }

  async ambienceToSendWith(sender: string): Promise<Ambience | undefined> {
    return this.#sendScreenOf(sender).ambience;
  }

  /** As the application would send the game the steps hold. */
  async firstRoundToSendWith(
    sender: string,
  ): Promise<{ readonly origin: DilemmaOrigin; readonly dilemmaId: string | undefined }> {
    const screen = this.#sendScreenOf(sender);
    const game = await this.#tryToSend(
      sender,
      // Two others, as an anonymous game needs.
      screen.members.length > 0 ? {} : { members: [SOMEONE_ELSE, SOMEONE_MORE] },
    );
    const [first] = game.settings.play.rounds;
    if (!first) throw new Error('The game to send has no rounds');
    return {
      origin: first.origin,
      dilemmaId: first.origin === 'specific' ? first.dilemma.dilemmaId : undefined,
    };
  }

  async sendScreenSeenBy(user: string): Promise<SendScreenView | undefined> {
    const screen = this.#sendScreens.get(user);
    return screen && { step: screen.step, sender: screen.nickname, members: screen.members };
  }

  // Playing a sent game

  async sentGameOf(setup: SentGameSetup): Promise<void> {
    const sender = setup.sender;
    const { identity, played } = this.#introduce(sender);
    const screen: SendScreen = {
      ...newSendScreen(sender),
      members: [...setup.members],
      ambience: setup.ambience ?? DEFAULT_CHOICES.ambience,
      deadlineHours: setup.deadlineHours ?? DEFAULT_DEADLINE_HOURS,
      anonymous: setup.anonymous ?? false,
      predictions: setup.predictions,
    };
    // Test data: the device of the sender played the dilemmas with the gap, so the game plays none.
    // The person in the gap does not vote theirs, and the scenarios count what each member votes.
    const { sentGameId } = await this.#sentGameCommand(() =>
      this.#sendGame.execute(this.#sendInput(identity, screen, [...played, ...GAP_DILEMMA_IDS])),
    );
    this.#sentGameId = sentGameId;
    await this.#sent(sentGameId);
    // The sender plays it on the device that sent it.
    await this.#openTheLink(sender, sentGameId);
  }

  async claimOnAnotherDevice(device: string, nickname: string): Promise<void> {
    await this.openTheSentGameLink(device);
    await this.#claim(device, nickname);
    if (this.#sentGameScreenOf(device).claimedMeanwhile) {
      throw new Error(`${device} could not claim ${nickname}`);
    }
  }

  async openTheSentGameLink(user: string): Promise<void> {
    await this.#openTheLink(user, this.#scenarioSentGameId());
  }

  async openAnUnknownSentGameLink(user: string): Promise<void> {
    await this.#openTheLink(user, UNKNOWN_SENT_GAME_ID);
  }

  /** The members the application shows who has not claimed one, if it shows them anything. */
  async membersSeenBy(user: string): Promise<readonly SentMemberView[]> {
    const view = await this.#sentGameViewOf(user).catch(refusedOrThrow);
    if (!view || view.you || view.members.every(({ claimed }) => claimed)) return [];
    return view.members.map(({ nickname, avatar, claimed }) => ({
      nickname,
      avatar: avatarText(avatar),
      claimable: !claimed,
    }));
  }

  async toldTheSentGameClosed(user: string): Promise<boolean> {
    const view = await this.#sentGameViewOf(user);
    return view.you === null && view.closed;
  }

  async claimNickname(user: string, nickname: string): Promise<void> {
    if (!this.#sentGameScreens.has(user)) await this.openTheSentGameLink(user);
    await this.#claim(user, nickname);
  }

  async claimNicknameWithAnotherAvatar(user: string, nickname: string): Promise<string> {
    if (!this.#sentGameScreens.has(user)) await this.openTheSentGameLink(user);
    const game = await this.#sentGameKept(this.#sentGameScreenOf(user).sentGameId);
    const had = game.members.find((member) => member.nickname === nickname)?.avatar;
    const other = AvatarVO.all().find(
      ({ face, color }) => face !== had?.face || color !== had?.color,
    )!;
    await this.#claim(user, nickname, other);
    return avatarText(other);
  }

  async letGoOfTheNickname(user: string): Promise<void> {
    await this.#sentGameCommand(() =>
      this.#letGoOfNickname.execute({
        identity: this.#playerCalled(user).identity,
        sentGameId: this.#sentGameScreenOf(user).sentGameId,
      }),
    );
  }

  async canLetGoOfTheNickname(user: string): Promise<boolean> {
    return (await this.#sentGameViewOf(user)).you?.canLetGoOfNickname ?? false;
  }

  async sitOut(user: string): Promise<void> {
    await this.#sentGameCommand(() =>
      this.#sitOut.execute({
        identity: this.#playerCalled(user).identity,
        sentGameId: this.#sentGameScreenOf(user).sentGameId,
      }),
    );
  }

  async playAgain(user: string): Promise<void> {
    await this.#sentGameCommand(() =>
      this.#playAgain.execute({
        identity: this.#playerCalled(user).identity,
        sentGameId: this.#sentGameScreenOf(user).sentGameId,
      }),
    );
  }

  async sitOutAs(user: string, nickname: string): Promise<void> {
    await this.claimNickname(user, nickname);
    await this.sitOut(user);
  }

  async sitOutFromTheHome(user: string, sender: string): Promise<void> {
    const games = await this.#listYourSentGames.execute({
      identity: this.#playerCalled(user).identity,
    });
    const game = games.find((each) => each.sender.nickname === sender);
    if (!game) throw new Error(`The home of ${user} has no game of ${sender}`);
    await this.#sentGameCommand(() =>
      this.#sitOut.execute({
        identity: this.#playerCalled(user).identity,
        sentGameId: game.sentGameId,
      }),
    );
  }

  removeFromTheHome(): Promise<void> {
    throw new Error('Only the device keeps what it removed: the scenario must be @screen');
  }

  async toldTheyDoNotPlay(user: string): Promise<boolean> {
    const { closed, you } = await this.#sentGameViewOf(user);
    return !closed && you !== null && you.sittingOut && !you.stoppedWaiting;
  }

  async stopWaitingFor(sender: string, member: string): Promise<void> {
    const input = await this.#managing(sender, member);
    const stop = (closing: boolean) =>
      this.#sentGameCommand(() => this.#stopWaiting.execute({ ...input, closing }));
    try {
      await stop(false);
    } catch (error) {
      if (!(error instanceof ClosesTheSentGameError)) throw error;
      // The device asks the sender to confirm it, and they do.
      await stop(true);
    }
  }

  async waitAgainFor(sender: string, member: string): Promise<void> {
    const input = await this.#managing(sender, member);
    await this.#sentGameCommand(() => this.#waitAgain.execute(input));
  }

  /** What the device of the sender asks for about that member of its sent game. */
  async #managing(sender: string, nickname: string): Promise<ManageSentGameMemberInput> {
    const { sentGameId } = this.#sentGameScreenOf(sender);
    const { members } = await this.#sentGameKept(sentGameId);
    const member = members.find((each) => each.nickname === nickname);
    if (!member) throw new Error(`The sent game has no member called ${nickname}`);
    return { identity: this.#playerCalled(sender).identity, sentGameId, memberId: member.id };
  }

  waitedForInTheSentGame(user: string): Promise<readonly string[]> {
    return this.missingSeenBy(user);
  }

  async toldTheGroupNoLongerWaits(user: string): Promise<boolean> {
    const { closed, you } = await this.#sentGameViewOf(user);
    return !closed && you !== null && you.stoppedWaiting;
  }

  async deleteTheSentGame(sender: string): Promise<void> {
    await this.#sentGameCommand(() =>
      this.#deleteSentGame.execute({
        identity: this.#playerCalled(sender).identity,
        sentGameId: this.#sentGameScreenOf(sender).sentGameId,
      }),
    );
  }

  async closeNow(sender: string): Promise<void> {
    await this.#sentGameCommand(() =>
      this.#closeNow.execute({
        identity: this.#playerCalled(sender).identity,
        sentGameId: this.#sentGameScreenOf(sender).sentGameId,
      }),
    );
  }

  /**
   * Only the sender manages it: the application lets the device stop waiting for another member,
   * close it now or delete it, or refuses it all to whoever is not the sender. Refused for any other
   * reason, the device could manage it.
   */
  async canManage(user: string): Promise<boolean> {
    const { sentGameId } = this.#sentGameScreenOf(user);
    const game = await this.#sentGameKept(sentGameId);
    const own = game.memberOf(this.#playerCalled(user).identity)?.id;
    const other = game.members.find(({ id }) => id !== own && id !== game.senderId);
    const refusals = [
      await this.#refusalOnACopy(user, (copy, input) =>
        new StopWaitingUseCase(copy, this.#clock, new InMemoryUsage()).execute({
          ...input,
          memberId: other?.id ?? '',
          closing: false,
        }),
      ),
      await this.#refusalOnACopy(user, (copy, input) =>
        new CloseNowUseCase(copy, this.#clock, new InMemoryUsage()).execute(input),
      ),
      await this.#refusalOnACopy(user, (copy, input) =>
        new DeleteSentGameUseCase(copy, this.#clock).execute(input),
      ),
    ];
    return refusals.some((refusal) => !(refusal instanceof NotTheSenderError));
  }

  async canDeleteTheSentGame(user: string): Promise<boolean> {
    const refusal = await this.#refusalOnACopy(user, (copy, input) =>
      new DeleteSentGameUseCase(copy, this.#clock).execute(input),
    );
    return refusal === undefined;
  }

  async canCloseTheSentGame(user: string): Promise<boolean> {
    const refusal = await this.#refusalOnACopy(user, (copy, input) =>
      new CloseNowUseCase(copy, this.#clock, new InMemoryUsage()).execute(input),
    );
    return refusal === undefined;
  }

  /** Why the application refuses it to the device, on a copy of the game nothing else reads. */
  async #refusalOnACopy(
    user: string,
    attempt: (
      copy: InMemorySentGameRepository,
      input: { readonly identity: string; readonly sentGameId: string },
    ) => Promise<void>,
  ): Promise<unknown> {
    const { sentGameId } = this.#sentGameScreenOf(user);
    const copy = new InMemorySentGameRepository();
    await copy.save(await this.#sentGameKept(sentGameId));
    try {
      await attempt(copy, { identity: this.#playerCalled(user).identity, sentGameId });
      return undefined;
    } catch (error) {
      return error;
    }
  }

  /** Going back to the home is the device's: the application keeps the game as it was. */
  async goBackToTheHomeFromTheSentGame(user: string): Promise<void> {
    this.#playerCalled(user);
  }

  goBack(): Promise<void> {
    throw new Error('Only the device goes back in its history: the scenario must be @screen');
  }

  homeSeenBy(): Promise<boolean> {
    throw new Error('Only the device shows its home: the scenario must be @screen');
  }

  /** The home asks the application for the sent games each time it shows. */
  async goToTheHome(user: string): Promise<void> {
    this.#playerCalled(user);
  }

  async sentGamesOnTheHome(user: string): Promise<readonly SentGameOnTheHome[]> {
    const games = await this.#listYourSentGames.execute({
      identity: this.#playerCalled(user).identity,
    });
    return games.map(({ sender, state, dilemmasLeft, dilemmaCount, waitingFor }) => ({
      sender: sender.nickname,
      state,
      dilemmasLeft,
      dilemmaCount,
      waitingFor,
    }));
  }

  seeTheSentResultToItsEnd(): Promise<void> {
    throw new Error('Only the device knows it went through a result: the scenario must be @screen');
  }

  invitedToPlayLiveBy(): Promise<boolean> {
    throw new Error('Only the device invites to play live: the scenario must be @screen');
  }

  /** As the room server, which runs each claim in a command of its own, one after the other. */
  async claimAtOnce(devices: readonly string[], nickname: string): Promise<void> {
    for (const device of devices) await this.openTheSentGameLink(device);
    await Promise.all(devices.map((device) => this.#claim(device, nickname)));
  }

  async nicknameClaimedBy(user: string): Promise<string | undefined> {
    const sentGameId = this.#sentGameScreens.get(user)?.sentGameId ?? this.#sentGameId;
    const game = sentGameId && (await this.#sentGames.findById(sentGameId));
    return (game && game.memberOf(this.#introduce(user).identity)?.nickname) || undefined;
  }

  async toldToChooseAnotherNickname(user: string): Promise<boolean> {
    return this.#sentGameScreenOf(user).claimedMeanwhile;
  }

  async sentGameRefusalSeenBy(user: string): Promise<SentGameRefusal | undefined> {
    try {
      const view = await this.#sentGameViewOf(user);
      return !view.you && view.members.every(({ claimed }) => claimed) ? 'taken' : undefined;
    } catch (error) {
      if (error instanceof SentGameNotFoundError) return 'gone';
      if (error instanceof AdultsOnlySentGameError) return 'adults';
      throw error;
    }
  }

  async askedWhoTheyAre(user: string): Promise<boolean> {
    return (await this.membersSeenBy(user)).length > 0;
  }

  /** The dilemma the member answers: the next one, or the one they change; none once finished. */
  async sentDilemmaSeenBy(user: string): Promise<SentDilemmaView | undefined> {
    const view = await this.#sentGameViewOf(user);
    const position = this.#positionOn(user, view);
    if (!view.you || position === undefined) return undefined;
    const { dilemmaId } = view.you.dilemmas[position]!;
    const vote = view.you.answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote;
    return { position: position + 1, chosen: vote ? optionTextOf(dilemmaId, vote) : null };
  }

  async answerSentDilemmas(user: string, count = Infinity): Promise<void> {
    if (!this.#sentGameScreens.has(user)) await this.openTheSentGameLink(user);
    for (let answered = 0; answered < count; answered++) {
      const view = await this.#sentGameViewOf(user);
      const position = this.#positionOn(user, view);
      if (!view.you || position === undefined) {
        if (count === Infinity) return;
        throw new Error(`${user} has no dilemma left to answer`);
      }
      const dilemma = view.you.dilemmas[position]!;
      await this.#answerSent(user, view, dilemma.options[0]!.optionId);
    }
  }

  async dilemmasOfTheSentGame(): Promise<number> {
    return (await this.#sentGameKept(this.#scenarioSentGameId())).dilemmas.length;
  }

  /** A timer would count from a time the game kept: it keeps none per dilemma nor per answer. */
  async timerSeenBy(user: string): Promise<boolean> {
    const game = await this.#sentGameKept(this.#sentGameScreenOf(user).sentGameId);
    const member = game.memberOf(this.#playerCalled(user).identity);
    if (!member) throw new Error(`${user} plays no member of the sent game`);
    return (
      'timePerDilemmaSeconds' in game.settings.play ||
      game.answersOf(member.id).some(({ responseTimeMs }) => responseTimeMs !== null)
    );
  }

  async chooseToChangeTheAnswers(user: string): Promise<void> {
    const view = await this.#sentGameViewOf(user);
    if (!view.you || view.you.nextPosition !== null || view.closed) {
      throw new Error(`${user} has not finished a sent game still open`);
    }
    const answered = this.#answeredPositions(view);
    this.#sentGameScreenOf(user).changing = answered[0];
  }

  async changeTheSentAnswer(user: string): Promise<void> {
    const view = await this.#sentGameViewOf(user);
    const position = this.#sentGameScreenOf(user).changing;
    if (!view.you || position === undefined) throw new Error(`${user} changes no answer`);
    const { dilemmaId, options } = view.you.dilemmas[position]!;
    const before = view.you.answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote;
    const other = options.find(({ optionId }) => optionId !== before);
    if (!other) throw new Error(`The dilemma ${dilemmaId} has no other option`);
    await this.#answerSent(user, view, other.optionId);
  }

  async sentPredictionsOf(user: string, position: number): Promise<readonly string[] | undefined> {
    const game = await this.#sentGameKept(this.#sentGameScreenOf(user).sentGameId);
    const member = game.memberOf(this.#playerCalled(user).identity);
    const dilemma = game.dilemmas[position - 1];
    if (!member || !dilemma) return undefined;
    const answer = game
      .answersOf(member.id)
      .find(({ dilemmaId }) => dilemmaId === dilemma.dilemmaId);
    if (!answer) return undefined;
    return answer.votePredictions.map(
      ({ playerId }) => game.members.find(({ id }) => id === playerId)?.nickname ?? playerId,
    );
  }

  async sentVoteOf(user: string, position: number): Promise<string | null | undefined> {
    const game = await this.#sentGameKept(this.#sentGameScreenOf(user).sentGameId);
    const member = game.memberOf(this.#playerCalled(user).identity);
    const dilemma = game.dilemmas[position - 1];
    if (!member || !dilemma) return undefined;
    const answer = game
      .answersOf(member.id)
      .find(({ dilemmaId }) => dilemmaId === dilemma.dilemmaId);
    if (!answer) return undefined;
    return answer.vote === null ? null : optionTextOf(dilemma.dilemmaId, answer.vote);
  }

  async finishTheSentGame(user: string): Promise<void> {
    this.#sentGameScreenOf(user).changing = undefined;
    await this.answerSentDilemmas(user);
  }

  async missingSeenBy(user: string): Promise<readonly string[]> {
    const view = await this.#sentGameViewOf(user);
    return view.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname);
  }

  async votedSeenBy(user: string): Promise<readonly string[]> {
    const { members } = await this.#sentGameViewOf(user);
    return members
      .filter(({ finished, sittingOut }) => finished && !sittingOut)
      .map(({ nickname }) => nickname);
  }

  async notPlayingSeenBy(user: string): Promise<readonly string[]> {
    const { members } = await this.#sentGameViewOf(user);
    return members.filter(({ sittingOut }) => sittingOut).map(({ nickname }) => nickname);
  }

  /** The votes of others in what the application gives the device. */
  /**
   * What the view of `user` holds of the answers of the others: their votes in a result, anything
   * the members carry beyond who they are and whether they finished, and answers in their own part
   * beyond the dilemmas they answered.
   */
  async othersAnswersSeenBy(user: string): Promise<number> {
    const view = await this.#sentGameViewOf(user);
    const own = view.you?.memberId;
    const votesInTheResult = (view.result?.reveals ?? [])
      .flatMap(({ votes }) => votes)
      .filter(({ playerId, vote }) => playerId !== own && vote !== null).length;
    const whoTheyAre = new Set([
      'memberId',
      'nickname',
      'avatar',
      'claimed',
      'finished',
      'sittingOut',
    ]);
    // How far each one got, and whom the sender stopped waiting for, go only to the sender.
    const onlyToTheSender = new Set(['dilemmasLeft', 'stoppedWaiting']);
    const isSender = own !== undefined && own === view.sender.memberId;
    const moreOfTheMembers = view.members.flatMap((member) =>
      Object.entries(member).filter(
        ([key, value]) =>
          !whoTheyAre.has(key) && !(onlyToTheSender.has(key) && (value === null || isSender)),
      ),
    ).length;
    const answeredByThem = view.you ? (view.you.nextPosition ?? view.dilemmaCount) : 0;
    const moreAnswers = Math.max(0, (view.you?.answers.length ?? 0) - answeredByThem);
    return votesInTheResult + moreOfTheMembers + moreAnswers;
  }

  async remindTheGroup(user: string): Promise<void> {
    const screen = this.#sentGameScreenOf(user);
    await this.#recordSentGameShare.execute({
      identity: this.#playerCalled(user).identity,
      sentGameId: screen.sentGameId,
      what: 'reminder',
    });
    screen.reminded = true;
  }

  /** What the reminder says comes from what the application has of the game, and its link. */
  async reminderSharedBy(user: string): Promise<SentGameReminderView | undefined> {
    const screen = this.#sentGameScreenOf(user);
    if (!screen.reminded) return undefined;
    const view = await this.#sentGameViewOf(user);
    return {
      missing: view.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname),
      saysWhenItCloses: !view.closed && view.deadlineAt.getTime() > this.#clock.now().getTime(),
      leadsToTheSentGame: (await this.#getSentGamePreview.execute(screen.sentGameId)) !== null,
    };
  }

  async sentGameClosed(): Promise<boolean> {
    const game = await this.#sentGameKept(this.#scenarioSentGameId());
    return game.isClosedAt(this.#clock.now());
  }

  /** The member's own answer closed the game, which has its result, and its link leads to it. */
  async resultReadyToldTo(
    user: string,
  ): Promise<{ readonly ready: boolean; readonly canTellTheGroup: boolean }> {
    const screen = this.#sentGameScreenOf(user);
    const view = await this.#sentGameViewOf(user);
    return {
      ready: screen.closedIt && view.result !== null,
      canTellTheGroup: (await this.#getSentGamePreview.execute(screen.sentGameId)) !== null,
    };
  }

  async endTheDeadline(): Promise<void> {
    const game = await this.#sentGameKept(this.#scenarioSentGameId());
    this.#clock.advance(Math.max(0, game.deadlineAt.getTime() - this.#clock.now().getTime()));
    await this.#closeSentGames.execute();
  }

  async letHoursPassSinceTheSentGameClosed(hours: number): Promise<void> {
    this.#clock.advance(hours * MS_PER_HOUR);
    await this.#closeSentGames.execute();
  }

  async didNotVoteSeenBy(user: string): Promise<readonly number[]> {
    const view = await this.#sentGameViewOf(user);
    if (!view.you || !view.result) throw new Error(`${user} sees no result`);
    const ids = view.you.dilemmas.map(({ dilemmaId }) => dilemmaId);
    return view.result.didNotVote.map(({ dilemmaId }) => ids.indexOf(dilemmaId) + 1);
  }

  /** Whether the application takes the member's answer to the first dilemma, as it is or new. */
  async canAnswerTheSentGame(user: string): Promise<boolean> {
    const view = await this.#sentGameViewOf(user);
    if (!view.you) return false;
    const { dilemmaId, options } = view.you.dilemmas[0]!;
    const before = view.you.answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote;
    try {
      await this.#answerSent(user, view, before ?? options[0]!.optionId, 0);
      return true;
    } catch (error) {
      if (error instanceof SentGameClosedError) return false;
      throw error;
    }
  }

  /**
   * The result as the application gives it: each reveal there at once, with what it carries, the
   * results and when it is deleted.
   */
  async sentResultSeenBy(user: string): Promise<SentResultView> {
    const view = await this.#sentGameViewOf(user);
    const reveals = view.result?.reveals ?? [];
    return {
      reveals: reveals.map((reveal) => ({
        position: reveal.position + 1,
        reactions: 'dilemmaReactions' in reveal || 'voteReactions' in reveal,
        waitsForOthers: !view.closed,
      })),
      results: (view.result?.ranking.length ?? 0) > 0,
      titles: (view.result?.titles ?? []).map(({ title }) => TITLE_NAMES[title]),
      saysWhenItIsDeleted: view.deletedAt !== null,
    };
  }

  async sentResultShownTo(user: string): Promise<boolean> {
    const view = await this.#sentGameViewOf(user);
    return view.you !== null && view.result !== null;
  }

  async likeInTheSentResult(user: string, position: number): Promise<void> {
    const screen = this.#sentGameScreens.get(user);
    if (!screen) await this.openTheSentGameLink(user);
    await this.#likeSentDilemma.execute({
      identity: this.#playerCalled(user).identity,
      sentGameId: this.#sentGameScreenOf(user).sentGameId,
      position: position - 1,
      liked: true,
    });
  }

  async whatIsKeptOfTheSentGame(): Promise<{ readonly game: boolean; readonly likes: number }> {
    const sentGameId = this.#scenarioSentGameId();
    const dilemmaIds = this.#sentGameDilemmas.get(sentGameId) ?? [];
    return {
      game: (await this.#sentGames.findById(sentGameId)) !== undefined,
      likes: this.#likes.likes.filter(({ dilemmaId }) => dilemmaIds.includes(dilemmaId)).length,
    };
  }

  /** The device that opens the link is past the first access, as the room server asks it to be. */
  async #openTheLink(user: string, sentGameId: string): Promise<void> {
    this.#introduce(user);
    if (!(await this.#passesTheFirstAccess(user))) {
      throw new Error(`${user} opens the link before the first access`);
    }
    this.#sentGameScreens.set(user, {
      sentGameId,
      changing: undefined,
      claimedMeanwhile: false,
      closedIt: false,
      reminded: false,
    });
    // The nickname kept for the device is claimed as it opens the link, as the web does.
    const view = await this.#sentGameViewOf(user).catch(refusedOrThrow);
    const kept = view?.members.find(({ memberId }) => memberId === view.keptForYou);
    if (kept) await this.#claim(user, kept.nickname);
  }

  /** The device claims the member with that nickname; another device may have just claimed it. */
  async #claim(user: string, nickname: string, avatar?: Avatar): Promise<void> {
    const screen = this.#sentGameScreenOf(user);
    const game = await this.#sentGameKept(screen.sentGameId);
    const member = game.members.find((candidate) => candidate.nickname === nickname);
    if (!member) throw new Error(`The sent game has no member called ${nickname}`);
    try {
      await this.#sentGameCommand(() =>
        this.#claimNickname.execute({
          identity: this.#playerCalled(user).identity,
          sentGameId: screen.sentGameId,
          memberId: member.id,
          ...(avatar && { avatar: { face: avatar.face, hair: avatar.hair, color: avatar.color } }),
        }),
      );
      screen.claimedMeanwhile = false;
    } catch (error) {
      if (!(error instanceof MemberClaimedError)) throw error;
      screen.claimedMeanwhile = true;
    }
  }

  /**
   * The member answers the dilemma they are on, or the one in that position: that vote, the same
   * predicted of everyone they predict, and Ready in an anonymous game; the person in the gap
   * predicts alone. Changing answers, they go on to the next one they answered.
   */
  async #answerSent(
    user: string,
    view: GetSentGameOutput,
    vote: string,
    at = this.#positionOn(user, view),
  ): Promise<void> {
    const screen = this.#sentGameScreenOf(user);
    const you = view.you!;
    const dilemma = you.dilemmas[at!]!;
    await this.#sentGameCommand(() =>
      this.#answerSentDilemma.execute({
        identity: this.#playerCalled(user).identity,
        sentGameId: screen.sentGameId,
        dilemmaId: dilemma.dilemmaId,
        answer: {
          vote: dilemma.personInTheGap === you.memberId ? null : vote,
          votePredictions: dilemma.playersToPredict.map((playerId) => ({ playerId, vote })),
          ready: view.settings.variant === 'anonymous',
          language: DEFAULT_CHOICES.deviceLanguage,
        },
      }),
    );
    if (screen.changing !== undefined) {
      screen.changing = this.#answeredPositions(view).find((answered) => answered > at!);
    }
    const after = await this.#sentGameViewOf(user);
    screen.closedIt ||= !view.closed && after.closed;
  }

  /** The position (from 0) of the dilemma the device is on; none once finished or closed. */
  #positionOn(user: string, view: GetSentGameOutput): number | undefined {
    if (!view.you || view.closed) return undefined;
    return this.#sentGameScreenOf(user).changing ?? view.you.nextPosition ?? undefined;
  }

  /** The positions (from 0) of the dilemmas the member answered. */
  #answeredPositions(view: GetSentGameOutput): number[] {
    const you = view.you!;
    return you.dilemmas.flatMap(({ dilemmaId }, position) =>
      you.answers.some((answer) => answer.dilemmaId === dilemmaId) ? [position] : [],
    );
  }

  /** What the application shows the device of the sent game it has open. */
  async #sentGameViewOf(user: string): Promise<GetSentGameOutput> {
    return this.#getSentGame.execute({
      identity: this.#playerCalled(user).identity,
      sentGameId: this.#sentGameScreenOf(user).sentGameId,
      language: DEFAULT_CHOICES.deviceLanguage,
    });
  }

  #sentGameScreenOf(user: string): SentGameScreen {
    const screen = this.#sentGameScreens.get(user);
    if (!screen) throw new Error(`${user} has opened no link of a sent game`);
    return screen;
  }

  #sendScreenOf(sender: string): SendScreen {
    const screen = this.#sendScreens.get(sender);
    if (!screen) throw new Error(`${sender} is not on the steps to send a game`);
    return screen;
  }

  #scenarioSentGameId(): string {
    if (!this.#sentGameId) throw new Error('The scenario has no sent game');
    return this.#sentGameId;
  }

  async #sentGameKept(sentGameId: string | undefined): Promise<SentGame> {
    const game = sentGameId && (await this.#sentGames.findById(sentGameId));
    if (!game) throw new Error('The scenario has no sent game kept');
    return game;
  }

  /** A game was sent: the last one, whose dilemmas the scenario may look for after it is deleted. */
  async #sent(sentGameId: string): Promise<void> {
    this.#lastSentGameId = sentGameId;
    const game = await this.#sentGameKept(sentGameId);
    this.#sentGameDilemmas.set(
      sentGameId,
      game.dilemmas.map(({ dilemmaId }) => dilemmaId),
    );
  }

  /** What the steps to send a game hand the application, as the web sends it. */
  #sendInput(identity: string, screen: SendScreen, played: readonly string[]): SendGameInput {
    return {
      identity,
      senderNickname: screen.nickname,
      senderAvatar: screen.avatar,
      memberNicknames: screen.members,
      ambience: screen.ambience ?? DEFAULT_CHOICES.ambience,
      ...(screen.anonymous && { settings: { ...SETTINGS_TO_SEND, variant: 'anonymous' as const } }),
      ...(screen.dilemma && {
        settings: settingsWithTheDilemma(
          screen.ambience ?? DEFAULT_CHOICES.ambience,
          screen.dilemma.dilemmaId,
        ),
        fromDilemma: screen.dilemma.from,
      }),
      deadlineHours: screen.deadlineHours,
      predictions: predictionsOf(screen),
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: DEFAULT_CHOICES.deviceLanguage,
      playedDilemmaIds: played,
      fromAnother: screen.fromAnother,
      ...(screen.name !== undefined && { name: screen.name }),
    };
  }

  /**
   * Why the application would not send the game the sender has set up, with those changes, if it
   * would not.
   */
  async #refusalToSend(sender: string, changes: SendChanges): Promise<Error | undefined> {
    try {
      await this.#tryToSend(sender, changes);
      return undefined;
    } catch (error) {
      if (error instanceof Error) return error;
      throw error;
    }
  }

  /**
   * The game the application would send, as the sender has set it up with those changes, which it
   * sends to a store of its own that nothing else reads.
   */
  async #tryToSend(sender: string, changes: SendChanges): Promise<SentGame> {
    const { identity, played } = this.#introduce(sender);
    const { settings, ...rest } = changes;
    const screen = { ...(this.#sendScreens.get(sender) ?? newSendScreen(sender)), ...rest };
    const repository = new InMemorySentGameRepository();
    const { sentGameId } = await new SendGameUseCase(
      {
        repository,
        dilemmaCatalog: this.#catalog,
        sealProvider: this.#sealProvider,
        idGenerator: new SequentialIdGenerator(),
        linkIdGenerator: new SequentialLinkIdGenerator(),
        randomness: new SequentialRandomness(),
        clock: this.#clock,
        usage: new InMemoryUsage(),
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
    ).execute({ ...this.#sendInput(identity, screen, played), ...(settings && { settings }) });
    return (await repository.findById(sentGameId))!;
  }

  /** Whether the device is past the first access; one the scenario never brought in finished it. */
  async #passesTheFirstAccess(user: string): Promise<boolean> {
    if (!this.#devices.has(user)) return true;
    try {
      await this.#firstAccessGate.ensureDone(this.#playerCalled(user).identity);
      return true;
    } catch (error) {
      if (error instanceof FirstAccessRequiredError) return false;
      throw error;
    }
  }

  /** One command on the sent games at a time, as the room server runs each locking its game. */
  async #sentGameCommand<T>(command: () => Promise<T>): Promise<T> {
    const run = this.#sentGameCommands.then(command, command);
    this.#sentGameCommands = run.catch(() => undefined);
    return run;
  }

  // The daily dilemma and the leagues, as the application runs them (acceptance-leagues.ts).

  readonly #daily = new AcceptanceLeagues({
    clock: this.#clock,
    seals: this.#sealProvider,
    identityOf: (user) => this.#introduce(user).identity,
    ensureDevice: async (user) => {
      this.#introduce(user);
      if (!this.#devices.has(user)) await this.finishFirstAccess(user);
    },
    ensureFirstAccess: async (user) => {
      const { identity } = this.#introduce(user);
      if (this.#devices.has(user)) await this.#firstAccessGate.ensureDone(identity);
    },
    openTheAppFromALink: async (user) => {
      if (this.#devices.has(user)) await this.openApp(user);
    },
    dilemmaReports: new ModerationDilemmaReports(this.#moderation.receiveDilemmaReport),
    worldNicknameReports: new ModerationWorldNicknameReports(
      this.#moderation.receiveNicknameReport,
    ),
    worldPoints: this.#worldPoints,
    worldNicknames: this.#worldNicknames,
    playedLeagueDays: new PlayedLeagueDaysInResearch(this.#contributeGames),
    votedFromItsLink: (identity, vote) => this.#contributeVote(identity, vote, 'link'),
    votedAlone: async (identity, ambience, { counted, ...vote }) => {
      await this.#recordAnalyticsEvent.execute({
        identity,
        fact: { kind: 'daily-voted-alone', ambience },
      });
      if (counted) await this.#contributeVote(identity, vote, 'daily');
    },
    teachModeration: (dilemmaId, text) => this.#moderationCatalog.learn(dilemmaId, text),
  });

  readonly scheduleTheDailyDilemmas: GameDriver['scheduleTheDailyDilemmas'] = (...args) =>
    (
      this.#daily.scheduleTheDailyDilemmas as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['scheduleTheDailyDilemmas']>
    )(...args);
  readonly dailyDilemmaOfToday: GameDriver['dailyDilemmaOfToday'] = (...args) =>
    (
      this.#daily.dailyDilemmaOfToday as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyDilemmaOfToday']>
    )(...args);
  readonly deviceLanguage: GameDriver['deviceLanguage'] = (...args) =>
    (
      this.#daily.deviceLanguage as (...each: unknown[]) => ReturnType<GameDriver['deviceLanguage']>
    )(...args);
  readonly deviceTimeZone: GameDriver['deviceTimeZone'] = (...args) =>
    (
      this.#daily.deviceTimeZone as (...each: unknown[]) => ReturnType<GameDriver['deviceTimeZone']>
    )(...args);
  readonly openTheHome: GameDriver['openTheHome'] = (...args) =>
    (this.#daily.openTheHome as (...each: unknown[]) => ReturnType<GameDriver['openTheHome']>)(
      ...args,
    );
  readonly dailyDilemmasSeenBy: GameDriver['dailyDilemmasSeenBy'] = (...args) =>
    (
      this.#daily.dailyDilemmasSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyDilemmasSeenBy']>
    )(...args);
  readonly worldAnswersOfTheDailyDilemma: GameDriver['worldAnswersOfTheDailyDilemma'] = (...args) =>
    (
      this.#daily.worldAnswersOfTheDailyDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldAnswersOfTheDailyDilemma']>
    )(...args);
  readonly worldAnswersCountedOfTheDailyDilemma: GameDriver['worldAnswersCountedOfTheDailyDilemma'] =
    (...args) =>
      (
        this.#daily.worldAnswersCountedOfTheDailyDilemma as (
          ...each: unknown[]
        ) => ReturnType<GameDriver['worldAnswersCountedOfTheDailyDilemma']>
      )(...args);
  readonly voteTheDailyDilemmaFromItsLink: GameDriver['voteTheDailyDilemmaFromItsLink'] = (user) =>
    this.#daily.voteTheDailyDilemmaFromItsLink(user);
  readonly voteTheDailyDilemma: GameDriver['voteTheDailyDilemma'] = (...args) =>
    (
      this.#daily.voteTheDailyDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['voteTheDailyDilemma']>
    )(...args);
  readonly tryToVoteTheDailyDilemma: GameDriver['tryToVoteTheDailyDilemma'] = (...args) =>
    (
      this.#daily.tryToVoteTheDailyDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['tryToVoteTheDailyDilemma']>
    )(...args);
  readonly dailyResultSeenBy: GameDriver['dailyResultSeenBy'] = (...args) =>
    (
      this.#daily.dailyResultSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyResultSeenBy']>
    )(...args);
  readonly shareTheDailyResult: GameDriver['shareTheDailyResult'] = (...args) =>
    (
      this.#daily.shareTheDailyResult as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['shareTheDailyResult']>
    )(...args);
  readonly showTheVoteOnTheDailyCard: GameDriver['showTheVoteOnTheDailyCard'] = (...args) =>
    (
      this.#daily.showTheVoteOnTheDailyCard as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['showTheVoteOnTheDailyCard']>
    )(...args);
  readonly dailyCardOf: GameDriver['dailyCardOf'] = (...args) =>
    (this.#daily.dailyCardOf as (...each: unknown[]) => ReturnType<GameDriver['dailyCardOf']>)(
      ...args,
    );
  readonly dailyVoteKeptOf: GameDriver['dailyVoteKeptOf'] = (...args) =>
    (
      this.#daily.dailyVoteKeptOf as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyVoteKeptOf']>
    )(...args);
  readonly untilMidnightIn: GameDriver['untilMidnightIn'] = (...args) =>
    (
      this.#daily.untilMidnightIn as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['untilMidnightIn']>
    )(...args);
  readonly timePasses: GameDriver['timePasses'] = (...args) =>
    (this.#daily.timePasses as (...each: unknown[]) => ReturnType<GameDriver['timePasses']>)(
      ...args,
    );
  readonly sweep: GameDriver['sweep'] = (...args) =>
    (this.#daily.sweep as (...each: unknown[]) => ReturnType<GameDriver['sweep']>)(...args);
  readonly worldPointsOfTheWeek: GameDriver['worldPointsOfTheWeek'] = (...args) =>
    (
      this.#daily.worldPointsOfTheWeek as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldPointsOfTheWeek']>
    )(...args);
  readonly worldSplitOfToday: GameDriver['worldSplitOfToday'] = (...args) =>
    (
      this.#daily.worldSplitOfToday as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldSplitOfToday']>
    )(...args);
  readonly endTodayEverywhere: GameDriver['endTodayEverywhere'] = (...args) =>
    (
      this.#daily.endTodayEverywhere as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['endTodayEverywhere']>
    )(...args);
  readonly endTheWeekEverywhere: GameDriver['endTheWeekEverywhere'] = (...args) =>
    (
      this.#daily.endTheWeekEverywhere as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['endTheWeekEverywhere']>
    )(...args);
  readonly weeksPassSinceLastWeekEnded: GameDriver['weeksPassSinceLastWeekEnded'] = (...args) =>
    (
      this.#daily.weeksPassSinceLastWeekEnded as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['weeksPassSinceLastWeekEnded']>
    )(...args);
  readonly worldPointsKeptOf: GameDriver['worldPointsKeptOf'] = (...args) =>
    (
      this.#daily.worldPointsKeptOf as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldPointsKeptOf']>
    )(...args);
  readonly openTheWorldRanking: GameDriver['openTheWorldRanking'] = (...args) =>
    (
      this.#daily.openTheWorldRanking as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheWorldRanking']>
    )(...args);
  readonly worldRankingSeenBy: GameDriver['worldRankingSeenBy'] = (...args) =>
    (
      this.#daily.worldRankingSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldRankingSeenBy']>
    )(...args);
  readonly chooseTheWorldNickname: GameDriver['chooseTheWorldNickname'] = (...args) =>
    (
      this.#daily.chooseTheWorldNickname as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['chooseTheWorldNickname']>
    )(...args);
  readonly reportTheWorldNickname: GameDriver['reportTheWorldNickname'] = (...args) =>
    (
      this.#daily.reportTheWorldNickname as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['reportTheWorldNickname']>
    )(...args);
  readonly worldPredictionOfferedTo: GameDriver['worldPredictionOfferedTo'] = (...args) =>
    (
      this.#daily.worldPredictionOfferedTo as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldPredictionOfferedTo']>
    )(...args);
  readonly predictTheWorldAfterTheLeague: GameDriver['predictTheWorldAfterTheLeague'] = (...args) =>
    (
      this.#daily.predictTheWorldAfterTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['predictTheWorldAfterTheLeague']>
    )(...args);
  readonly canPredictTheWorldAfterTheLeague: GameDriver['canPredictTheWorldAfterTheLeague'] = (
    ...args
  ) =>
    (
      this.#daily.canPredictTheWorldAfterTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['canPredictTheWorldAfterTheLeague']>
    )(...args);
  readonly worldPointsPendingToldTo: GameDriver['worldPointsPendingToldTo'] = (...args) =>
    (
      this.#daily.worldPointsPendingToldTo as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['worldPointsPendingToldTo']>
    )(...args);
  readonly noClassicDilemmaToday: GameDriver['noClassicDilemmaToday'] = (...args) =>
    (
      this.#daily.noClassicDilemmaToday as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['noClassicDilemmaToday']>
    )(...args);
  readonly visitorWithTheFirstAccessDone: GameDriver['visitorWithTheFirstAccessDone'] = (...args) =>
    (
      this.#daily.visitorWithTheFirstAccessDone as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['visitorWithTheFirstAccessDone']>
    )(...args);
  readonly seeTheWidget: GameDriver['seeTheWidget'] = (...args) =>
    (this.#daily.seeTheWidget as (...each: unknown[]) => ReturnType<GameDriver['seeTheWidget']>)(
      ...args,
    );
  readonly widgetSeenBy: GameDriver['widgetSeenBy'] = (...args) =>
    (this.#daily.widgetSeenBy as (...each: unknown[]) => ReturnType<GameDriver['widgetSeenBy']>)(
      ...args,
    );
  readonly chooseInTheWidget: GameDriver['chooseInTheWidget'] = (...args) =>
    (
      this.#daily.chooseInTheWidget as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['chooseInTheWidget']>
    )(...args);
  readonly dailyVoteOpenedFromTheWidget: GameDriver['dailyVoteOpenedFromTheWidget'] = (...args) =>
    (
      this.#daily.dailyVoteOpenedFromTheWidget as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyVoteOpenedFromTheWidget']>
    )(...args);
  readonly campaignSourceOfTheApp: GameDriver['campaignSourceOfTheApp'] = (...args) =>
    (
      this.#daily.campaignSourceOfTheApp as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['campaignSourceOfTheApp']>
    )(...args);
  readonly storedOnTheDeviceOf: GameDriver['storedOnTheDeviceOf'] = (...args) =>
    (
      this.#daily.storedOnTheDeviceOf as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['storedOnTheDeviceOf']>
    )(...args);
  readonly widgetLayoutSeenBy: GameDriver['widgetLayoutSeenBy'] = (...args) =>
    (
      this.#daily.widgetLayoutSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['widgetLayoutSeenBy']>
    )(...args);
  readonly turnDownTheDailyReminder: GameDriver['turnDownTheDailyReminder'] = (...args) =>
    (
      this.#daily.turnDownTheDailyReminder as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['turnDownTheDailyReminder']>
    )(...args);
  readonly dailyReminderOfferedTo: GameDriver['dailyReminderOfferedTo'] = (...args) =>
    (
      this.#daily.dailyReminderOfferedTo as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyReminderOfferedTo']>
    )(...args);
  readonly acceptTheDailyReminder: GameDriver['acceptTheDailyReminder'] = (...args) =>
    (
      this.#daily.acceptTheDailyReminder as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['acceptTheDailyReminder']>
    )(...args);
  readonly dailyReminderOnFor: GameDriver['dailyReminderOnFor'] = (...args) =>
    (
      this.#daily.dailyReminderOnFor as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyReminderOnFor']>
    )(...args);
  readonly switchTheDailyReminderInSettings: GameDriver['switchTheDailyReminderInSettings'] = (
    ...args
  ) =>
    (
      this.#daily.switchTheDailyReminderInSettings as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['switchTheDailyReminderInSettings']>
    )(...args);
  readonly dailyReminderRefusalSeenBy: GameDriver['dailyReminderRefusalSeenBy'] = (...args) =>
    (
      this.#daily.dailyReminderRefusalSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyReminderRefusalSeenBy']>
    )(...args);
  readonly untilTheHourIn: GameDriver['untilTheHourIn'] = (...args) =>
    (
      this.#daily.untilTheHourIn as (...each: unknown[]) => ReturnType<GameDriver['untilTheHourIn']>
    )(...args);
  readonly noticesOf: GameDriver['noticesOf'] = (...args) =>
    (this.#daily.noticesOf as (...each: unknown[]) => ReturnType<GameDriver['noticesOf']>)(...args);
  readonly deviceWithoutNotices: GameDriver['deviceWithoutNotices'] = (...args) =>
    (
      this.#daily.deviceWithoutNotices as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['deviceWithoutNotices']>
    )(...args);
  readonly openTheLastNotice: GameDriver['openTheLastNotice'] = (...args) =>
    (
      this.#daily.openTheLastNotice as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheLastNotice']>
    )(...args);
  readonly leagueOf: GameDriver['leagueOf'] = (...args) =>
    (this.#daily.leagueOf as (...each: unknown[]) => ReturnType<GameDriver['leagueOf']>)(...args);
  readonly leagueTimeZone: GameDriver['leagueTimeZone'] = (...args) =>
    (
      this.#daily.leagueTimeZone as (...each: unknown[]) => ReturnType<GameDriver['leagueTimeZone']>
    )(...args);
  readonly playTheDailyDilemmaWithTheLeague: GameDriver['playTheDailyDilemmaWithTheLeague'] = (
    ...args
  ) =>
    (
      this.#daily.playTheDailyDilemmaWithTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['playTheDailyDilemmaWithTheLeague']>
    )(...args);
  readonly createTheLeague: GameDriver['createTheLeague'] = (...args) =>
    (
      this.#daily.createTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['createTheLeague']>
    )(...args);
  readonly spicyLeagueLockedFor: GameDriver['spicyLeagueLockedFor'] = (...args) =>
    (
      this.#daily.spicyLeagueLockedFor as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['spicyLeagueLockedFor']>
    )(...args);
  readonly canChangeTheDailyDilemmasOfTheLeague: GameDriver['canChangeTheDailyDilemmasOfTheLeague'] =
    (...args) =>
      (
        this.#daily.canChangeTheDailyDilemmasOfTheLeague as (
          ...each: unknown[]
        ) => ReturnType<GameDriver['canChangeTheDailyDilemmasOfTheLeague']>
      )(...args);
  readonly leagueInvitationSharedBy: GameDriver['leagueInvitationSharedBy'] = (...args) =>
    (
      this.#daily.leagueInvitationSharedBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueInvitationSharedBy']>
    )(...args);
  readonly membersOfTheLeague: GameDriver['membersOfTheLeague'] = (...args) =>
    (
      this.#daily.membersOfTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['membersOfTheLeague']>
    )(...args);
  readonly nicknameInTheLeague: GameDriver['nicknameInTheLeague'] = (...args) =>
    (
      this.#daily.nicknameInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['nicknameInTheLeague']>
    )(...args);
  readonly leaguesOnTheHome: GameDriver['leaguesOnTheHome'] = (...args) =>
    (
      this.#daily.leaguesOnTheHome as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leaguesOnTheHome']>
    )(...args);
  readonly founderOfTheLeague: GameDriver['founderOfTheLeague'] = (...args) =>
    (
      this.#daily.founderOfTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['founderOfTheLeague']>
    )(...args);
  readonly openTheLeagueLink: GameDriver['openTheLeagueLink'] = (...args) =>
    (
      this.#daily.openTheLeagueLink as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheLeagueLink']>
    )(...args);
  readonly openAnUnknownLeagueLink: GameDriver['openAnUnknownLeagueLink'] = (...args) =>
    (
      this.#daily.openAnUnknownLeagueLink as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openAnUnknownLeagueLink']>
    )(...args);
  readonly leagueMembersSeenBy: GameDriver['leagueMembersSeenBy'] = (...args) =>
    (
      this.#daily.leagueMembersSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueMembersSeenBy']>
    )(...args);
  readonly joinTheLeague: GameDriver['joinTheLeague'] = (...args) =>
    (this.#daily.joinTheLeague as (...each: unknown[]) => ReturnType<GameDriver['joinTheLeague']>)(
      ...args,
    );
  readonly leagueRefusalSeenBy: GameDriver['leagueRefusalSeenBy'] = (...args) =>
    (
      this.#daily.leagueRefusalSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueRefusalSeenBy']>
    )(...args);
  readonly dailyDilemmasOfTheLeagueSeenBy: GameDriver['dailyDilemmasOfTheLeagueSeenBy'] = (
    ...args
  ) =>
    (
      this.#daily.dailyDilemmasOfTheLeagueSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['dailyDilemmasOfTheLeagueSeenBy']>
    )(...args);
  readonly memberJoinsTheLeague: GameDriver['memberJoinsTheLeague'] = (...args) =>
    (
      this.#daily.memberJoinsTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['memberJoinsTheLeague']>
    )(...args);
  readonly toPredictInTheLeagueBy: GameDriver['toPredictInTheLeagueBy'] = (...args) =>
    (
      this.#daily.toPredictInTheLeagueBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['toPredictInTheLeagueBy']>
    )(...args);
  readonly predictWhoJoinedTheLeague: GameDriver['predictWhoJoinedTheLeague'] = (...args) =>
    (
      this.#daily.predictWhoJoinedTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['predictWhoJoinedTheLeague']>
    )(...args);
  readonly untilTheLeagueDayCloses: GameDriver['untilTheLeagueDayCloses'] = (...args) =>
    (
      this.#daily.untilTheLeagueDayCloses as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['untilTheLeagueDayCloses']>
    )(...args);
  readonly answerCountsInTheClosedLeagueDay: GameDriver['answerCountsInTheClosedLeagueDay'] = (
    ...args
  ) =>
    (
      this.#daily.answerCountsInTheClosedLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['answerCountsInTheClosedLeagueDay']>
    )(...args);
  readonly changeTheLeagueProfile: GameDriver['changeTheLeagueProfile'] = (...args) =>
    this.#daily.changeTheLeagueProfile(...args);
  readonly leagueMemberAvatarSeenBy: GameDriver['leagueMemberAvatarSeenBy'] = (...args) =>
    this.#daily.leagueMemberAvatarSeenBy(...args);
  readonly joinTheLeagueOn: GameDriver['joinTheLeagueOn'] = (...args) =>
    (
      this.#daily.joinTheLeagueOn as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['joinTheLeagueOn']>
    )(...args);
  readonly openTheLeague: GameDriver['openTheLeague'] = (...args) =>
    (this.#daily.openTheLeague as (...each: unknown[]) => ReturnType<GameDriver['openTheLeague']>)(
      ...args,
    );
  readonly startTheLeagueDay: GameDriver['startTheLeagueDay'] = (...args) =>
    (
      this.#daily.startTheLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['startTheLeagueDay']>
    )(...args);
  readonly predictedInTheLeagueBy: GameDriver['predictedInTheLeagueBy'] = (...args) =>
    (
      this.#daily.predictedInTheLeagueBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['predictedInTheLeagueBy']>
    )(...args);
  readonly votesInTheLeague: GameDriver['votesInTheLeague'] = (...args) =>
    (
      this.#daily.votesInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['votesInTheLeague']>
    )(...args);
  readonly answerTheLeagueDay: GameDriver['answerTheLeagueDay'] = (...args) =>
    (
      this.#daily.answerTheLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['answerTheLeagueDay']>
    )(...args);
  readonly leagueVoteOf: GameDriver['leagueVoteOf'] = (...args) =>
    (this.#daily.leagueVoteOf as (...each: unknown[]) => ReturnType<GameDriver['leagueVoteOf']>)(
      ...args,
    );
  readonly canChangeTheLeagueAnswer: GameDriver['canChangeTheLeagueAnswer'] = (...args) =>
    (
      this.#daily.canChangeTheLeagueAnswer as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['canChangeTheLeagueAnswer']>
    )(...args);
  readonly leagueDaySeenBy: GameDriver['leagueDaySeenBy'] = (...args) =>
    (
      this.#daily.leagueDaySeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueDaySeenBy']>
    )(...args);
  readonly answerOfTheLeagueSeen: GameDriver['answerOfTheLeagueSeen'] = (...args) =>
    (
      this.#daily.answerOfTheLeagueSeen as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['answerOfTheLeagueSeen']>
    )(...args);
  readonly tellTheLeague: GameDriver['tellTheLeague'] = (...args) =>
    (this.#daily.tellTheLeague as (...each: unknown[]) => ReturnType<GameDriver['tellTheLeague']>)(
      ...args,
    );
  readonly reportTheLeagueDilemma: GameDriver['reportTheLeagueDilemma'] = (...args) =>
    (
      this.#daily.reportTheLeagueDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['reportTheLeagueDilemma']>
    )(...args);
  readonly canReportTheLeagueDilemma: GameDriver['canReportTheLeagueDilemma'] = (...args) =>
    (
      this.#daily.canReportTheLeagueDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['canReportTheLeagueDilemma']>
    )(...args);
  readonly othersKnowingOfTheLeagueReport: GameDriver['othersKnowingOfTheLeagueReport'] = (
    ...args
  ) =>
    (
      this.#daily.othersKnowingOfTheLeagueReport as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['othersKnowingOfTheLeagueReport']>
    )(...args);
  readonly leagueReminderSharedBy: GameDriver['leagueReminderSharedBy'] = (...args) =>
    (
      this.#daily.leagueReminderSharedBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueReminderSharedBy']>
    )(...args);
  readonly leagueDayClosed: GameDriver['leagueDayClosed'] = (...args) =>
    (
      this.#daily.leagueDayClosed as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueDayClosed']>
    )(...args);
  readonly revealOfTheLeagueDay: GameDriver['revealOfTheLeagueDay'] = (...args) =>
    (
      this.#daily.revealOfTheLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['revealOfTheLeagueDay']>
    )(...args);
  readonly inactiveInTheLeague: GameDriver['inactiveInTheLeague'] = (...args) =>
    (
      this.#daily.inactiveInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['inactiveInTheLeague']>
    )(...args);
  readonly pointsInTheLeague: GameDriver['pointsInTheLeague'] = (...args) =>
    (
      this.#daily.pointsInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['pointsInTheLeague']>
    )(...args);
  readonly weeklyRankingSeenBy: GameDriver['weeklyRankingSeenBy'] = (...args) =>
    (
      this.#daily.weeklyRankingSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['weeklyRankingSeenBy']>
    )(...args);
  readonly lastWeekRankingSeenBy: GameDriver['lastWeekRankingSeenBy'] = (...args) =>
    (
      this.#daily.lastWeekRankingSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['lastWeekRankingSeenBy']>
    )(...args);
  readonly mentalistsOfTheWeekSeenBy: GameDriver['mentalistsOfTheWeekSeenBy'] = (...args) =>
    (
      this.#daily.mentalistsOfTheWeekSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['mentalistsOfTheWeekSeenBy']>
    )(...args);
  readonly weekVotedInTheLeague: GameDriver['weekVotedInTheLeague'] = (...args) =>
    (
      this.#daily.weekVotedInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['weekVotedInTheLeague']>
    )(...args);
  readonly titlesOfTheWeekSeenBy: GameDriver['titlesOfTheWeekSeenBy'] = (...args) =>
    (
      this.#daily.titlesOfTheWeekSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['titlesOfTheWeekSeenBy']>
    )(...args);
  readonly untilTheWeekCloses: GameDriver['untilTheWeekCloses'] = (...args) =>
    (
      this.#daily.untilTheWeekCloses as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['untilTheWeekCloses']>
    )(...args);
  readonly shareTheMentalistOfTheWeek: GameDriver['shareTheMentalistOfTheWeek'] = (...args) =>
    (
      this.#daily.shareTheMentalistOfTheWeek as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['shareTheMentalistOfTheWeek']>
    )(...args);
  readonly openTheLeagueFromTheHome: GameDriver['openTheLeagueFromTheHome'] = (...args) =>
    (
      this.#daily.openTheLeagueFromTheHome as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheLeagueFromTheHome']>
    )(...args);
  readonly openTheLeagueOn: GameDriver['openTheLeagueOn'] = (...args) =>
    (
      this.#daily.openTheLeagueOn as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheLeagueOn']>
    )(...args);
  readonly leagueHomeSeenBy: GameDriver['leagueHomeSeenBy'] = (...args) =>
    (
      this.#daily.leagueHomeSeenBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueHomeSeenBy']>
    )(...args);
  readonly leaveTheLeagueReveal: GameDriver['leaveTheLeagueReveal'] = (...args) =>
    (
      this.#daily.leaveTheLeagueReveal as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leaveTheLeagueReveal']>
    )(...args);
  readonly goOnFromTheLeagueReveal: GameDriver['goOnFromTheLeagueReveal'] = (...args) =>
    (
      this.#daily.goOnFromTheLeagueReveal as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['goOnFromTheLeagueReveal']>
    )(...args);
  readonly openTheClosedLeagueDay: GameDriver['openTheClosedLeagueDay'] = (...args) =>
    (
      this.#daily.openTheClosedLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['openTheClosedLeagueDay']>
    )(...args);
  readonly noDailyDilemmaToday: GameDriver['noDailyDilemmaToday'] = (...args) =>
    (
      this.#daily.noDailyDilemmaToday as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['noDailyDilemmaToday']>
    )(...args);
  readonly mentalistCardOf: GameDriver['mentalistCardOf'] = (...args) =>
    (
      this.#daily.mentalistCardOf as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['mentalistCardOf']>
    )(...args);
  readonly leaveTheLeague: GameDriver['leaveTheLeague'] = (...args) =>
    (
      this.#daily.leaveTheLeague as (...each: unknown[]) => ReturnType<GameDriver['leaveTheLeague']>
    )(...args);
  readonly leagueAnswerKeptOf: GameDriver['leagueAnswerKeptOf'] = (...args) =>
    (
      this.#daily.leagueAnswerKeptOf as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueAnswerKeptOf']>
    )(...args);
  readonly deleteTheLeague: GameDriver['deleteTheLeague'] = (...args) =>
    (
      this.#daily.deleteTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['deleteTheLeague']>
    )(...args);
  readonly restInTheLeague: GameDriver['restInTheLeague'] = (...args) =>
    (
      this.#daily.restInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['restInTheLeague']>
    )(...args);
  readonly restsInTheLeague: GameDriver['restsInTheLeague'] = (...args) =>
    (
      this.#daily.restsInTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['restsInTheLeague']>
    )(...args);
  readonly restingLeaguesOnTheHome: GameDriver['restingLeaguesOnTheHome'] = (...args) =>
    (
      this.#daily.restingLeaguesOnTheHome as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['restingLeaguesOnTheHome']>
    )(...args);
  readonly leagueWaitingFor: GameDriver['leagueWaitingFor'] = (...args) =>
    (
      this.#daily.leagueWaitingFor as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['leagueWaitingFor']>
    )(...args);
  readonly takeOutOfTheLeague: GameDriver['takeOutOfTheLeague'] = (...args) =>
    (
      this.#daily.takeOutOfTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['takeOutOfTheLeague']>
    )(...args);
  readonly bringBackToTheLeague: GameDriver['bringBackToTheLeague'] = (...args) =>
    (
      this.#daily.bringBackToTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['bringBackToTheLeague']>
    )(...args);
  readonly takenOutOfTheLeagueBy: GameDriver['takenOutOfTheLeagueBy'] = (...args) =>
    (
      this.#daily.takenOutOfTheLeagueBy as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['takenOutOfTheLeagueBy']>
    )(...args);
  readonly canManageTheLeague: GameDriver['canManageTheLeague'] = (...args) =>
    (
      this.#daily.canManageTheLeague as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['canManageTheLeague']>
    )(...args);
  readonly keptOfTheLeagueDay: GameDriver['keptOfTheLeagueDay'] = (...args) =>
    (
      this.#daily.keptOfTheLeagueDay as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['keptOfTheLeagueDay']>
    )(...args);
}

/**
 * Why the room server did not review what the player wrote, if that is what the error says. The
 * form is the player's: the server keeps nothing of what they wrote, nor loses it.
 */
function notReviewedBy(error: unknown): DilemmaNotReviewedView | undefined {
  if (error instanceof DailyLimitReachedError) {
    return { notReviewed: 'daily limit', keepsWhatWasWritten: true };
  }
  if (error instanceof AutomaticFilterUnavailableError) {
    return { notReviewed: 'filter unavailable', keepsWhatWasWritten: true };
  }
  return undefined;
}
