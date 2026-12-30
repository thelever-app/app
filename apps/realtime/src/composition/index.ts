import { createServer, type Server } from 'node:http';
import type { Logger } from '@thelever-app/db';
import {
  type DilemmaRepository,
  type Translator,
  GetDilemmaPreviewUseCase,
  GetWorldResultUseCase,
  VoteAloneUseCase,
  type WorldResultRepository,
} from '@thelever-app/dilemmas';
import type { RecordAnalyticsEvent } from '@thelever-app/analytics';
import { GiveFeedbackUseCase } from '@thelever-app/feedback';
import {
  AcceptDocumentUseCase,
  AnswerResearchQuestionUseCase,
  DATASET_CONSENT_VERSIONS,
  type DeletionLog,
  GetConsentUseCase,
  GetResearchConsentUseCase,
  type ObjectsToAnalytics,
  PUBLISHED_VERSIONS,
  type PublishedVersions,
  ShowResearchReminderUseCase,
} from '@thelever-app/consent';
import {
  DeclareAgeUseCase,
  GetFirstAccessUseCase,
  OpenAppUseCase,
  type PersonalDataStore,
  type SignInLinkEmails,
  type SignInLinks,
} from '@thelever-app/identity';
import { AgesInIdentity } from '@thelever-app/integrations/consent';
import { FirstAccessSealProvider } from '@thelever-app/integrations/game';
import type { DilemmaFilter } from '@thelever-app/moderation';
import type { WebSocketServer } from 'ws';
import { createApp } from '../app.ts';
import {
  MergeDeviceEndpoint,
  SendSignInLinkEndpoint,
  SignOutEndpoint,
} from '../account/account.endpoints.ts';
import {
  ForgottenPlayersEndpoint,
  GetHistoryEndpoint,
  UploadHistoryEndpoint,
} from '../history/history.endpoints.ts';
import { type AccountUseCases, accountUseCases } from './account.ts';
import type { CountryLookup } from '../first-access/country-lookup.ts';
import {
  AcceptDocumentEndpoint,
  DeclareAgeEndpoint,
  OpenAppEndpoint,
  requiringFirstAccess,
} from '../first-access/first-access.endpoints.ts';
import { MeteredConsentCounters } from '../first-access/metered-consent-counters.ts';
import { RandomResearchIds } from '../first-access/random-research-ids.ts';
import {
  AnswerResearchQuestionEndpoint,
  ShowResearchReminderEndpoint,
} from '../first-access/research-consent.endpoints.ts';
import { type ContributeVote, contributingVotes } from '../research/contribute-vote.ts';
import { contributeVoteAloneOf } from './research.ts';
import { FirstAccessGate } from '@thelever-app/integrations/first-access';
import { KeyedLock } from '../concurrency/keyed-lock.ts';
import { authentication } from '../http/authentication.ts';
import { httpErrorHandler } from '../http/error-handler.ts';
import { HealthEndpoint } from '../http/health.endpoint.ts';
import { type AppPage, FetchedAppPage } from '../sent-games/app-page.ts';
import { SentGamePageEndpoint } from '../sent-games/sent-game-page.endpoint.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import type { AccessGate } from '../identity/access-gate.ts';
import type { AppCheckVerifier } from '../identity/app-check-verifier.ts';
import type { TokenVerifier } from '../identity/token-verifier.ts';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import { RandomLinkIdGenerator } from '../rooms/random-link-id-generator.ts';
import {
  AnswerSentDilemmaEndpoint,
  ClaimNicknameEndpoint,
  ListYourSentGamesEndpoint,
  GetSentGameEndpoint,
  LikeSentDilemmaEndpoint,
  ReportSentDilemmaEndpoint,
  SendGameEndpoint,
  type SentGameUseCases,
  ShareSentGameEndpoint,
  SkipSentDilemmaEndpoint,
  LetGoOfNicknameEndpoint,
  SitOutEndpoint,
  PlayAgainEndpoint,
  StopWaitingEndpoint,
  WaitAgainEndpoint,
  DeleteSentGameEndpoint,
  CloseNowEndpoint,
  SearchDilemmasToSendEndpoint,
  SentGamePreviewEndpoint,
} from '../sent-games/sent-game.endpoints.ts';
import { errorCodeOf } from '../rooms/error-codes.ts';
import { CreateRoomEndpoint } from '../rooms/http/create-room.endpoint.ts';
import { DilemmaPreviewEndpoint } from '../rooms/http/dilemma-preview.endpoint.ts';
import { VoteAloneEndpoint } from '../rooms/http/vote-alone.endpoint.ts';
import {
  CastDailyVoteEndpoint,
  GetDailyDilemmasEndpoint,
} from '../daily-dilemmas/daily-dilemma.endpoints.ts';
import {
  GetDailyReminderEndpoint,
  RecordDailyReminderOpenedEndpoint,
  TurnOffDailyReminderEndpoint,
  TurnOnDailyReminderEndpoint,
} from '../daily-dilemmas/daily-reminder.endpoints.ts';
import {
  ChooseWorldNicknameEndpoint,
  GetWorldRankingEndpoint,
  PredictTheWorldEndpoint,
  ReportWorldNicknameEndpoint,
  WorldPredictionOfferEndpoint,
} from '../daily-dilemmas/world-ranking.endpoints.ts';
import {
  AnswerLeagueDayEndpoint,
  PredictLeagueDayEndpoint,
  BringBackToLeagueEndpoint,
  RemindLeagueEndpoint,
  ReportLeagueDilemmaEndpoint,
  LikeLeagueDilemmaEndpoint,
  FoundLeagueEndpoint,
  GetLeagueEndpoint,
  JoinLeagueEndpoint,
  LeaguePreviewEndpoint,
  LeaveLeagueEndpoint,
  RestInLeagueEndpoint,
  ChangeLeagueProfileEndpoint,
  ListYourLeaguesEndpoint,
  TakeOutOfLeagueEndpoint,
  type LeagueUseCases,
} from '../leagues/league.endpoints.ts';
import { WorldResultEndpoint } from '../rooms/http/world-result.endpoint.ts';
import {
  CancelRequestToComeBackEndpoint,
  CheckRequestToComeBackEndpoint,
  RequestToComeBackEndpoint,
} from '../rooms/http/request-to-come-back.endpoint.ts';
import { GoOnTomorrowEndpoint } from '../rooms/http/go-on-tomorrow.endpoint.ts';
import { JoinRoomEndpoint } from '../rooms/http/join-room.endpoint.ts';
import { RoomPreviewEndpoint } from '../rooms/http/room-preview.endpoint.ts';
import { SearchDilemmasEndpoint } from '../rooms/http/search-dilemmas.endpoint.ts';
import { RandomIdGenerator } from '../rooms/random-id-generator.ts';
import { SystemClock } from '../rooms/system-clock.ts';
import { RoundTimers } from '../rooms/round-timers.ts';
import { roundCommandHandlers } from '../rooms/sockets/round-commands.ts';
import { LeaveRoomHandler } from '../rooms/sockets/leave-room.handler.ts';
import { OwnStateCommandHandler } from '../rooms/sockets/own-state-command.handler.ts';
import type { RunCommand } from '../rooms/run-command.ts';
import { AnswerDilemmaHandler } from '../rooms/sockets/answer-dilemma.handler.ts';
import { ConnectHandler } from '../rooms/sockets/connect.handler.ts';
import { DisconnectHandler } from '../rooms/sockets/disconnect.handler.ts';
import { lobbyCommandHandlers } from '../rooms/sockets/lobby-commands.ts';
import { RoomSocketServer, type SocketLimits } from '../rooms/sockets/room-socket-server.ts';
import { SocketNotifier } from '../rooms/sockets/socket-notifier.ts';
import { StateSender } from '../rooms/sockets/state-sender.ts';
import { moderationUseCases, type ModerationUseCases } from './moderation.ts';
import { myDilemmaUseCases, type MyDilemmaUseCases } from './my-dilemmas.ts';
import { catalogUseCases, type CatalogUseCases } from './catalog.ts';
import {
  CatalogDilemmaEndpoint,
  CatalogOpenedEndpoint,
  ExploreCatalogEndpoint,
  LikeFromCatalogEndpoint,
  ReportFromCatalogEndpoint,
  SearchCatalogEndpoint,
} from '../catalog/catalog.endpoints.ts';
import {
  CancelPublicationEndpoint,
  CorrectTranslationEndpoint,
  CreateDilemmaEndpoint,
  MakeDilemmaPrivateEndpoint,
  PublishDilemmaEndpoint,
  DeleteDilemmaEndpoint,
  DiscardDilemmaChangesEndpoint,
  EditDilemmaEndpoint,
  GetMyDilemmaEndpoint,
  ListMyDilemmasEndpoint,
  PreviewDilemmaEndpoint,
} from '../my-dilemmas/my-dilemmas.endpoints.ts';
import { IllegalContentNoticeEndpoint } from '../moderation/http/illegal-content-notice.endpoint.ts';
import {
  ModerationNoticesEndpoint,
  SeeModerationNoticeEndpoint,
} from '../moderation/http/moderation-notices.endpoint.ts';
import { RoomCommandHandler } from '../rooms/sockets/room-command.handler.ts';
import { type Lifecycle, sharedLifecycle, type StopServing } from './shared-lifecycle.ts';
import { adaptersFor, type Storage } from './storage.ts';
import { deletionLogOf, privacyUseCases, type PrivacyUseCases } from './privacy.ts';
import { FeedbackOfferedEndpoint, GiveFeedbackEndpoint } from '../feedback/feedback.endpoints.ts';
import { InstallAcceptedEndpoint, InstallOfferedEndpoint } from '../install/install.endpoints.ts';
import { TheLeverSharedEndpoint } from '../thelever-share/thelever-shared.endpoint.ts';
import {
  AnalyticsObjectionEndpoint,
  MyDataEndpoint,
  RequestDataDeletionEndpoint,
  WithdrawGameConsentEndpoint,
} from '../my-data/my-data.endpoints.ts';
import {
  dilemmaCatalog,
  type GameCommands,
  gameCommands,
  type GameQueries,
  gameQueries,
  sentGameUseCases,
  leagueUseCases,
  type DailyDilemmaUseCases,
} from './use-cases.ts';

export type { Storage } from './storage.ts';

/** What changes between production and the tests. */
export interface RealtimeConfiguration {
  readonly tokenVerifier: TokenVerifier;
  /** The users of the authentication provider: a device that signs in to an account leaves it. */
  readonly identityProvider: PersonalDataStore;
  /** The links to sign in to an account, which the authentication provider generates. */
  readonly signInLinks: SignInLinks;
  /** The emails with those links: from the mailbox of the domain in dev and prod, else to a folder. */
  readonly signInLinkEmails: SignInLinkEmails;
  /** Whether a call must prove it comes from the app: in dev and prod, not locally. */
  readonly appCheckVerifier: AppCheckVerifier;
  /** Whether entering a room asks for the access code: in dev and prod while they are closed. */
  readonly accessGate: AccessGate;
  readonly pingIntervalMs: number;
  /** Tighter limits of the sockets than the defaults, as the tests use. */
  readonly socketLimits?: Partial<SocketLimits>;
  readonly storage: Storage;
  readonly logger: Logger;
  /** The origins the web is served from: only those may read the answers of the HTTP routes. */
  readonly webOrigins: readonly string[];
  /** The country of the address of a call, for the region the first access begins in. */
  readonly countryLookup: CountryLookup;
  /** The versions of the legal documents published; those of the code unless a test says otherwise. */
  readonly publishedVersions?: PublishedVersions;
  /**
   * The page of the web app, which the link to a sent game answers with; the one the first web
   * origin serves unless a test says otherwise.
   */
  readonly appPage?: AppPage;
  /**
   * The public key of the notices of the daily reminder (VAPID), which the browsers subscribe
   * with; none where this server sends no notices.
   */
  readonly noticesPublicKey?: string;
  /**
   * The automatic filter that reviews and classifies the dilemmas the players write: Claude in dev
   * and prod, scripted locally and in the tests.
   */
  readonly dilemmaFilter: DilemmaFilter;
  /** What translates a dilemma a player saves into every language: Claude in dev and prod. */
  readonly translator: Translator;
}

/** The HTTP server, not listening yet, and the room sockets attached to it. */
export interface RealtimeServer extends Lifecycle {
  readonly http: Server;
  readonly sockets: WebSocketServer;
}

/**
 * Composition root of the room server: the only place that decides which adapter sits behind
 * each port and what each adapter receives.
 */
export async function composeRealtimeServer(
  configuration: RealtimeConfiguration,
): Promise<RealtimeServer> {
  const { storage, logger } = configuration;

  // 1. The adapters of the storage, and the dilemmas Game plays with.
  const { notifierFor, runCommand, ...repositories } = await adaptersFor(storage);
  const catalog = dilemmaCatalog(repositories.dilemmaRepository, repositories.dilemmaQueries);
  const clock = new SystemClock();
  const published = configuration.publishedVersions ?? PUBLISHED_VERSIONS;
  // The first origin of the web is the one its links lead to, as the deploy lists it.
  const webOrigin = configuration.webOrigins[0] ?? '';

  // 2. The queries, and with them what sends each player the state of their room. One holder per
  // room at a time in this instance: its commands never interleave, and an event of the room
  // another instance published waits for the command in progress. Sending a game in its decision
  // phase sets the timer of its round in this instance.
  const roomLock = new KeyedLock();
  const randomness = new CryptoRandomness();
  const idGenerator = new RandomIdGenerator();
  const queries = gameQueries({ ...repositories, catalog, randomness, clock });
  const timers = new RoundTimers(
    (roomId) => commands.runOutRound.execute({ roomId }),
    clock,
    roomLock,
    runCommand,
    logger,
  );
  const stateSender = new StateSender(
    queries.getRoomState,
    queries.getGameState,
    clock,
    (roomId, endsAt) => timers.schedule(roomId, endsAt),
  );
  const socketNotifier = new SocketNotifier(stateSender);

  // 3. The commands, which notify the players of what changed, what Moderation receives, and the
  // rights of the players over their data, with the product analytics.
  const notifier = notifierFor(socketNotifier);
  const privacy = privacyUseCases({ ...repositories, notifier, idGenerator, clock, published });
  const account = accountUseCases(
    { ...repositories, notifier, idGenerator, clock, published },
    configuration,
    runCommand,
  );
  const firstAccess = firstAccessUseCases(
    repositories,
    published,
    clock,
    randomness,
    privacy.objectsToAnalytics,
    deletionLogOf({ ...repositories, idGenerator, clock }),
  );
  const { translator } = configuration;
  const moderation = moderationUseCases({
    ...repositories,
    notifier,
    dilemmaFilter: configuration.dilemmaFilter,
    translator,
    idGenerator,
    clock,
    logger,
  });
  const myDilemmas = myDilemmaUseCases({
    ...repositories,
    notifier,
    runCommand,
    dilemmaFilter: configuration.dilemmaFilter,
    translator,
    idGenerator,
    clock,
  });
  const catalogOfDilemmas = catalogUseCases({
    ...repositories,
    catalog,
    sealProvider: firstAccess.sealProvider,
    clock,
    moderation,
  });
  const sentGames = sentGameUseCases({
    ...repositories,
    catalog,
    idGenerator,
    linkIdGenerator: new RandomLinkIdGenerator(),
    randomness,
    clock,
    sealProvider: firstAccess.sealProvider,
    usage: privacy.usage,
    moderation,
  });
  const { daily, leagues } = leagueUseCases({
    ...repositories,
    idGenerator,
    linkIdGenerator: new RandomLinkIdGenerator(),
    clock,
    sealProvider: firstAccess.sealProvider,
    usage: privacy.usage,
    moderation,
  });
  const commands = gameCommands({
    ...repositories,
    moderation,
    catalog,
    notifier,
    idGenerator,
    linkIdGenerator: new RandomLinkIdGenerator(),
    randomness,
    clock,
    sealProvider: firstAccess.sealProvider,
    usage: privacy.usage,
  });

  // The votes given alone, which the consent gate decides on as they are cast.
  const contributeVote = contributingVotes(
    contributeVoteAloneOf({ ...repositories, clock }),
    runCommand,
    logger,
  );

  // 4. The HTTP routes and the room sockets on the same server.
  const http = createServer(
    createApp(
      [
        ...firstAccessEndpoints(
          firstAccess,
          configuration.countryLookup,
          runCommand,
          privacy.recordAnalyticsEvent,
        ),
        ...myDataEndpoints(privacy, firstAccess.gate, runCommand),
        ...feedbackEndpoints(
          new GiveFeedbackUseCase(repositories.feedback, idGenerator, clock),
          privacy,
          runCommand,
          firstAccess.gate,
        ),
        ...accountEndpoints(
          account,
          configuration.tokenVerifier,
          configuration.webOrigins,
          runCommand,
        ),
        ...httpEndpoints(
          commands,
          queries,
          dilemmaEndpoints(
            repositories.dilemmaRepository,
            repositories.worldResults,
            firstAccess.gate,
            firstAccess.sealProvider,
            privacy.recordAnalyticsEvent,
            contributeVote,
            runCommand,
          ),
          roomLock,
          runCommand,
          firstAccess.gate,
        ),
        ...moderationEndpoints(moderation, runCommand),
        ...myDilemmaEndpoints(myDilemmas, firstAccess.sealProvider, runCommand, firstAccess.gate),
        ...catalogEndpoints(
          catalogOfDilemmas,
          firstAccess.sealProvider,
          runCommand,
          firstAccess.gate,
          privacy.recordAnalyticsEvent,
        ),
        ...sentGameEndpoints(sentGames, runCommand, firstAccess.gate),
        ...leagueEndpoints(
          daily,
          leagues,
          firstAccess.sealProvider,
          runCommand,
          firstAccess.gate,
          configuration.noticesPublicKey ?? null,
          privacy.recordAnalyticsEvent,
          contributeVote,
        ),
        new SentGamePageEndpoint(
          sentGames.getSentGamePreview,
          configuration.appPage ?? new FetchedAppPage(`${webOrigin}/app.html`),
          webOrigin,
        ),
      ],
      {
        authenticate: authentication(
          configuration.tokenVerifier,
          configuration.appCheckVerifier,
          configuration.accessGate,
        ),
        errorHandler: httpErrorHandler(errorCodeOf),
        webOrigins: configuration.webOrigins,
      },
    ),
  );
  const roomSockets = roomSocketServer(configuration, {
    commands,
    socketNotifier,
    stateSender,
    roomLock,
    runCommand,
  });
  const sockets = roomSockets.attach(http);

  // 5. How it stops: alone in memory; in PostgreSQL, among the other instances.
  const stopServing: StopServing = async (code, reason) => {
    timers.clear();
    roomSockets.leave(code, reason);
    await new Promise((resolve) => sockets.close(resolve));
    await new Promise((resolve) => http.close(resolve));
  };
  const lifecycle =
    storage.kind === 'memory'
      ? aloneLifecycle(stopServing)
      : await sharedLifecycle(storage, {
          roomSockets,
          socketNotifier,
          roomLock,
          disconnectConnections: commands.disconnectConnections,
          runCommand,
          logger,
          stopServing,
        });
  return { http, sockets, ...lifecycle };
}

/** The use cases of the first access, from Identity and Consent, and what they give Game. */
interface FirstAccessUseCases {
  readonly openApp: OpenAppUseCase;
  readonly declareAge: DeclareAgeUseCase;
  readonly acceptDocument: AcceptDocumentUseCase;
  readonly getConsent: GetConsentUseCase;
  readonly getResearchConsent: GetResearchConsentUseCase;
  readonly answerResearchQuestion: AnswerResearchQuestionUseCase;
  readonly showResearchReminder: ShowResearchReminderUseCase;
  /** What stops who has not finished the first access. */
  readonly gate: FirstAccessGate;
  readonly sealProvider: FirstAccessSealProvider;
}

function firstAccessUseCases(
  {
    firstAccesses,
    acceptances,
    researchConsents,
    analyticsObjections,
  }: Pick<
    Awaited<ReturnType<typeof adaptersFor>>,
    'firstAccesses' | 'acceptances' | 'researchConsents' | 'analyticsObjections'
  >,
  published: PublishedVersions,
  clock: SystemClock,
  randomness: CryptoRandomness,
  objectsToAnalytics: ObjectsToAnalytics,
  deletionLog: DeletionLog,
): FirstAccessUseCases {
  const getFirstAccess = new GetFirstAccessUseCase(firstAccesses, clock);
  const getConsent = new GetConsentUseCase(acceptances, published);
  const getResearchConsent = new GetResearchConsentUseCase(
    researchConsents,
    DATASET_CONSENT_VERSIONS,
  );
  return {
    openApp: new OpenAppUseCase(firstAccesses, clock, randomness),
    declareAge: new DeclareAgeUseCase(firstAccesses, clock),
    acceptDocument: new AcceptDocumentUseCase(acceptances, published, clock),
    getConsent,
    getResearchConsent,
    answerResearchQuestion: new AnswerResearchQuestionUseCase(
      researchConsents,
      DATASET_CONSENT_VERSIONS,
      new RandomResearchIds(),
      new AgesInIdentity(getFirstAccess),
      analyticsObjections,
      new MeteredConsentCounters(),
      clock,
      deletionLog,
    ),
    showResearchReminder: new ShowResearchReminderUseCase(researchConsents, clock),
    gate: new FirstAccessGate(getFirstAccess, getConsent, getResearchConsent),
    sealProvider: new FirstAccessSealProvider(
      getFirstAccess,
      getConsent,
      objectsToAnalytics,
      getResearchConsent,
    ),
  };
}

/**
 * The routes of the first access: opening the app, the age and the legal documents; the research
 * question, which needs no first access done, since whoever withdrew the game consent must be able
 * to withdraw the research consent too; and its reminder, past it.
 */
function firstAccessEndpoints(
  {
    openApp,
    declareAge,
    acceptDocument,
    getConsent,
    getResearchConsent,
    answerResearchQuestion,
    showResearchReminder,
    gate,
  }: FirstAccessUseCases,
  countries: CountryLookup,
  runCommand: RunCommand,
  recordAnalyticsEvent: RecordAnalyticsEvent,
): HttpEndpoint[] {
  return [
    new OpenAppEndpoint(
      openApp,
      getConsent,
      getResearchConsent,
      countries,
      runCommand,
      recordAnalyticsEvent,
    ),
    new DeclareAgeEndpoint(declareAge, gate, runCommand),
    new AcceptDocumentEndpoint(acceptDocument, gate, runCommand),
    new AnswerResearchQuestionEndpoint(answerResearchQuestion, gate, runCommand),
    requiringFirstAccess(
      new ShowResearchReminderEndpoint(showResearchReminder, gate, runCommand),
      gate,
    ),
  ];
}

/**
 * The routes of Settings › Privacy and data: the code for requests by email, the permissions and
 * deleting the data. Withdrawing the game consent and objecting need no first access done: whoever
 * withdrew it is still asked for it.
 */
function myDataEndpoints(
  privacy: PrivacyUseCases,
  gate: FirstAccessGate,
  runCommand: RunCommand,
): HttpEndpoint[] {
  return [
    new MyDataEndpoint(privacy.getRequestCode, privacy.getConsent, privacy.objectsToAnalytics),
    new WithdrawGameConsentEndpoint(privacy.withdrawGameConsent, gate, runCommand),
    new AnalyticsObjectionEndpoint(
      privacy.objectToAnalytics,
      privacy.liftAnalyticsObjection,
      runCommand,
    ),
    new RequestDataDeletionEndpoint(privacy.requestDataDeletion, runCommand),
  ];
}

/**
 * The routes of the feedback, after the first access: giving it, and counting in the product
 * analytics that the device asked for it; that it offered to install TheLever, and the player
 * installed it; and that the player chose to share TheLever with another group.
 */
function feedbackEndpoints(
  giveFeedback: GiveFeedbackUseCase,
  privacy: PrivacyUseCases,
  runCommand: RunCommand,
  gate: FirstAccessGate,
): HttpEndpoint[] {
  return [
    new GiveFeedbackEndpoint(giveFeedback, runCommand),
    new FeedbackOfferedEndpoint(privacy.recordAnalyticsEvent, runCommand),
    new InstallOfferedEndpoint(privacy.recordAnalyticsEvent, runCommand),
    new InstallAcceptedEndpoint(privacy.recordAnalyticsEvent, runCommand),
    new TheLeverSharedEndpoint(privacy.recordAnalyticsEvent, runCommand),
  ].map((endpoint) => requiringFirstAccess(endpoint, gate));
}

/**
 * The routes of the account: the link to sign in, by email; signing in passes the data of the
 * device to it, signing out keeps a copy of what it accepted, and the history of its games.
 */
function accountEndpoints(
  account: AccountUseCases,
  tokenVerifier: TokenVerifier,
  webOrigins: readonly string[],
  runCommand: RunCommand,
): HttpEndpoint[] {
  return [
    new SendSignInLinkEndpoint(account.sendSignInLink, webOrigins),
    new MergeDeviceEndpoint(account.mergeDeviceIntoAccount, tokenVerifier),
    new SignOutEndpoint(account.signOut, tokenVerifier, runCommand),
    new UploadHistoryEndpoint(account.keepHistory, runCommand),
    new GetHistoryEndpoint(account.getHistory),
    new ForgottenPlayersEndpoint(account.forgottenPlayers),
  ];
}

function httpEndpoints(
  commands: GameCommands,
  queries: GameQueries,
  dilemmas: readonly HttpEndpoint[],
  roomLock: KeyedLock,
  runCommand: RunCommand,
  gate: FirstAccessGate,
): HttpEndpoint[] {
  return [
    new HealthEndpoint(),
    // Only who finished the first access creates a room or joins one.
    requiringFirstAccess(new CreateRoomEndpoint(commands.createRoom, runCommand), gate),
    new RoomPreviewEndpoint(queries.getRoomPreview),
    requiringFirstAccess(new JoinRoomEndpoint(commands.joinRoom, roomLock, runCommand), gate),
    new RequestToComeBackEndpoint(commands.requestToComeBack, roomLock, runCommand),
    new CheckRequestToComeBackEndpoint(commands.checkRequestToComeBack, roomLock, runCommand),
    new CancelRequestToComeBackEndpoint(commands.cancelRequestToComeBack, roomLock, runCommand),
    new SearchDilemmasEndpoint(queries.searchDilemmas),
    new GoOnTomorrowEndpoint(commands.goOnTomorrow, roomLock, runCommand),
    ...dilemmas,
  ];
}

/**
 * The routes of Dilemmas a link of the public web leads to: the preview of a dilemma, to play it
 * with the group or vote it alone, the vote and its world result.
 */
function dilemmaEndpoints(
  dilemmaRepository: DilemmaRepository,
  worldResults: WorldResultRepository,
  gate: FirstAccessGate,
  sealProvider: FirstAccessSealProvider,
  recordAnalyticsEvent: RecordAnalyticsEvent,
  contributeVote: ContributeVote,
  runCommand: RunCommand,
): HttpEndpoint[] {
  return [
    new DilemmaPreviewEndpoint(new GetDilemmaPreviewUseCase(dilemmaRepository), sealProvider),
    // Voting alone needs the game consent too: the vote counts for the world result.
    requiringFirstAccess(
      new VoteAloneEndpoint(
        new VoteAloneUseCase(dilemmaRepository, worldResults),
        sealProvider,
        recordAnalyticsEvent,
        contributeVote,
        runCommand,
      ),
      gate,
    ),
    new WorldResultEndpoint(
      new GetWorldResultUseCase(dilemmaRepository, worldResults),
      sealProvider,
    ),
  ];
}

/**
 * The routes of Moderation: the web form of notices, which anyone sends without the first access,
 * and the moderation notices of whoever calls.
 */
function moderationEndpoints(
  moderation: ModerationUseCases,
  runCommand: RunCommand,
): HttpEndpoint[] {
  return [
    new IllegalContentNoticeEndpoint(moderation.receiveIllegalContentNotice, runCommand),
    new ModerationNoticesEndpoint(moderation.getModerationNotices),
    new SeeModerationNoticeEndpoint(moderation.seeModerationNotice, runCommand),
  ];
}

/**
 * The routes of «Mis dilemas», for a player with an account who finished the first access: the age
 * decides whether a dilemma for adults is saved.
 */
function myDilemmaEndpoints(
  myDilemmas: MyDilemmaUseCases,
  sealProvider: FirstAccessSealProvider,
  runCommand: RunCommand,
  gate: FirstAccessGate,
): HttpEndpoint[] {
  return [
    new PreviewDilemmaEndpoint(myDilemmas.previewDilemma, sealProvider),
    new CreateDilemmaEndpoint(myDilemmas.saveDilemma, sealProvider),
    new EditDilemmaEndpoint(myDilemmas.saveDilemma, sealProvider),
    new ListMyDilemmasEndpoint(myDilemmas.listMyDilemmas, myDilemmas.getCreatorBlock),
    new GetMyDilemmaEndpoint(myDilemmas.getMyDilemma),
    new DiscardDilemmaChangesEndpoint(myDilemmas.discardDilemmaChanges, runCommand),
    new DeleteDilemmaEndpoint(myDilemmas.deleteDilemma, runCommand),
    new PublishDilemmaEndpoint(myDilemmas.publishDilemma, sealProvider),
    new CancelPublicationEndpoint(myDilemmas.cancelPublication, runCommand),
    new MakeDilemmaPrivateEndpoint(myDilemmas.makeDilemmaPrivate),
    new CorrectTranslationEndpoint(myDilemmas.correctTranslation),
  ].map((endpoint) => requiringFirstAccess(endpoint, gate));
}

/**
 * The routes of the catalog, which a player explores without an account: the age decides whether
 * they see a dilemma for adults, and only who finished the first access likes or reports one.
 */
function catalogEndpoints(
  catalog: CatalogUseCases,
  sealProvider: FirstAccessSealProvider,
  runCommand: RunCommand,
  gate: FirstAccessGate,
  recordAnalyticsEvent: RecordAnalyticsEvent,
): HttpEndpoint[] {
  return [
    new ExploreCatalogEndpoint(catalog.exploreCatalog, sealProvider),
    new SearchCatalogEndpoint(catalog.exploreCatalog, sealProvider),
    new CatalogDilemmaEndpoint(catalog.getCatalogDilemma, sealProvider),
    requiringFirstAccess(new CatalogOpenedEndpoint(recordAnalyticsEvent, runCommand), gate),
    requiringFirstAccess(new LikeFromCatalogEndpoint(catalog.likeFromCatalog, runCommand), gate),
    requiringFirstAccess(
      new ReportFromCatalogEndpoint(catalog.reportFromCatalog, runCommand),
      gate,
    ),
  ];
}

/**
 * The routes of the sent games. Only who finished the first access sends one, opens one or claims a
 * nickname: the age decides whether they see a game for adults.
 */
function sentGameEndpoints(
  sentGames: SentGameUseCases,
  runCommand: RunCommand,
  gate: FirstAccessGate,
): HttpEndpoint[] {
  return [
    requiringFirstAccess(new SendGameEndpoint(sentGames.sendGame, runCommand), gate),
    requiringFirstAccess(new GetSentGameEndpoint(sentGames.getSentGame), gate),
    requiringFirstAccess(new ListYourSentGamesEndpoint(sentGames.listYourSentGames), gate),
    requiringFirstAccess(new ClaimNicknameEndpoint(sentGames.claimNickname, runCommand), gate),
    requiringFirstAccess(
      new AnswerSentDilemmaEndpoint(sentGames.answerSentDilemma, runCommand),
      gate,
    ),
    new ReportSentDilemmaEndpoint(sentGames.reportSentDilemma, runCommand),
    new SkipSentDilemmaEndpoint(sentGames.skipSentDilemma, runCommand),
    new LetGoOfNicknameEndpoint(sentGames.letGoOfNickname, runCommand),
    new SitOutEndpoint(sentGames.sitOut, runCommand),
    new PlayAgainEndpoint(sentGames.playAgain, runCommand),
    new StopWaitingEndpoint(sentGames.stopWaiting, runCommand),
    new WaitAgainEndpoint(sentGames.waitAgain, runCommand),
    new DeleteSentGameEndpoint(sentGames.deleteSentGame, runCommand),
    new CloseNowEndpoint(sentGames.closeNow, runCommand),
    new LikeSentDilemmaEndpoint(sentGames.likeSentDilemma, runCommand),
    new ShareSentGameEndpoint(sentGames.recordSentGameShare),
    // Before the first access, which it says who invites to.
    new SentGamePreviewEndpoint(sentGames.getSentGamePreview),
    requiringFirstAccess(new SearchDilemmasToSendEndpoint(sentGames.searchDilemmasToSend), gate),
  ];
}

/**
 * The routes of the daily dilemmas and of the leagues. All after the first access, but the classic
 * daily dilemma for the widget: the game consent and the age decide whether one votes and sees the
 * spicy daily dilemma or a Spicy league.
 */
function leagueEndpoints(
  daily: DailyDilemmaUseCases,
  leagues: LeagueUseCases,
  sealProvider: FirstAccessSealProvider,
  runCommand: RunCommand,
  gate: FirstAccessGate,
  noticesPublicKey: string | null,
  recordAnalyticsEvent: RecordAnalyticsEvent,
  contributeVote: ContributeVote,
): HttpEndpoint[] {
  return [
    new GetDailyDilemmasEndpoint(daily.getDailyDilemmas, sealProvider),
    new GetWorldRankingEndpoint(daily.getWorldRanking, sealProvider),
    new ChooseWorldNicknameEndpoint(daily.chooseWorldNickname, runCommand),
    new ReportWorldNicknameEndpoint(daily.reportWorldNickname, runCommand),
    new WorldPredictionOfferEndpoint(daily.canPredictTheWorld),
    new PredictTheWorldEndpoint(daily.predictTheWorld, runCommand),
    new GetDailyReminderEndpoint(daily.getDailyReminder, noticesPublicKey),
    new TurnOnDailyReminderEndpoint(daily.turnOnDailyReminder, runCommand),
    new TurnOffDailyReminderEndpoint(daily.turnOffDailyReminder, runCommand),
    new RecordDailyReminderOpenedEndpoint(daily.recordDailyReminderOpened, runCommand),
    new CastDailyVoteEndpoint(
      daily.castDailyVote,
      daily.getDailyDilemmas,
      sealProvider,
      runCommand,
      recordAnalyticsEvent,
      contributeVote,
    ),
    new FoundLeagueEndpoint(leagues.foundLeague, runCommand),
    new ListYourLeaguesEndpoint(leagues.listYourLeagues, runCommand),
    new LeaguePreviewEndpoint(leagues.getLeaguePreview),
    new GetLeagueEndpoint(leagues.getLeague, runCommand),
    new JoinLeagueEndpoint(leagues.joinLeague, runCommand),
    new AnswerLeagueDayEndpoint(leagues.answerLeagueDay, daily.offerDailyReminder, runCommand),
    new PredictLeagueDayEndpoint(leagues.predictLeagueDay, runCommand),
    new LeaveLeagueEndpoint(leagues.leaveLeague, runCommand),
    new ChangeLeagueProfileEndpoint(leagues.changeLeagueProfile, runCommand),
    new RestInLeagueEndpoint(leagues.restInLeague, runCommand),
    new TakeOutOfLeagueEndpoint(leagues.takeOutOfLeague, runCommand),
    new BringBackToLeagueEndpoint(leagues.bringBackToLeague, runCommand),
    new RemindLeagueEndpoint(leagues.recordLeagueReminder),
    new ReportLeagueDilemmaEndpoint(leagues.reportLeagueDilemma, runCommand),
    new LikeLeagueDilemmaEndpoint(leagues.likeLeagueDilemma, runCommand),
  ].map((endpoint) => requiringFirstAccess(endpoint, gate));
}

/** What the handlers of the room sockets share. */
interface SocketParts {
  readonly commands: GameCommands;
  readonly socketNotifier: SocketNotifier;
  readonly stateSender: StateSender;
  readonly roomLock: KeyedLock;
  readonly runCommand: RunCommand;
}

function roomSocketServer(
  { tokenVerifier, appCheckVerifier, pingIntervalMs, logger, socketLimits }: RealtimeConfiguration,
  { commands, socketNotifier, stateSender, roomLock, runCommand }: SocketParts,
): RoomSocketServer {
  const disconnect = new DisconnectHandler(
    commands.disconnectPlayer,
    socketNotifier,
    roomLock,
    runCommand,
  );
  const handlers = [
    new ConnectHandler(
      commands.connectPlayer,
      tokenVerifier,
      appCheckVerifier,
      socketNotifier,
      roomLock,
      stateSender,
      disconnect,
      runCommand,
    ),
    new AnswerDilemmaHandler(commands.answerDilemma, roomLock, stateSender, runCommand),
    ...lobbyCommandHandlers(commands, roomLock, runCommand),
    ...roundCommandHandlers(commands, roomLock, runCommand),
    new LeaveRoomHandler(commands.leaveRoom, socketNotifier, roomLock, runCommand),
    new OwnStateCommandHandler(
      'report-dilemma',
      ({ dilemmaId, reason, comment, language }, { roomId, playerId }) =>
        commands.reportDilemma.execute({
          roomId,
          playerId,
          dilemmaId,
          reason,
          language,
          ...(comment !== undefined && { comment }),
        }),
      roomLock,
      stateSender,
      runCommand,
    ),
    // Nothing changes in the room: nobody else learns about it.
    new RoomCommandHandler(
      'report-nickname',
      ({ playerId: reportedPlayerId, reason, comment }, { roomId, playerId }) =>
        commands.reportNickname.execute({
          roomId,
          playerId,
          reportedPlayerId,
          reason,
          ...(comment !== undefined && { comment }),
        }),
      roomLock,
      runCommand,
    ),
    new OwnStateCommandHandler(
      'skip-dilemma',
      ({ dilemmaId }, { roomId, playerId }) =>
        commands.skipDilemma.execute({ roomId, playerId, dilemmaId }),
      roomLock,
      stateSender,
      runCommand,
    ),
  ];
  return new RoomSocketServer(
    handlers,
    disconnect,
    errorCodeOf,
    pingIntervalMs,
    logger,
    socketLimits,
  );
}

/** In memory there is nobody to tell: leaving cleanly is stopping. */
function aloneLifecycle(stopServing: StopServing): Lifecycle {
  const close = () => stopServing(1001, 'going away');
  return { shutdown: close, close };
}
