import type { SentGameUseCases } from '../sent-games/sent-game.endpoints.ts';
import type { LeagueUseCases } from '../leagues/league.endpoints.ts';

import {
  CastDailyVoteUseCase,
  type DailyReminderRepository,
  type DailySchedule,
  GetDailyReminderUseCase,
  OfferDailyReminderUseCase,
  RecordDailyReminderOpenedUseCase,
  TurnOffDailyReminderUseCase,
  TurnOnDailyReminderUseCase,
  type DailyVoteRepository,
  FindDailyVoteUseCase,
  FindScheduledDailyDilemmaUseCase,
  GetDailyDilemmasUseCase,
  ReadDailyDilemmaUseCase,
  type WorldResultRepository,
  type DilemmaQueries,
  type DilemmaRepository,
  FindCandidatesUseCase,
  LikeableFromCatalogUseCase,
  GetDilemmasUseCase,
  SearchDilemmasUseCase as SearchCatalogUseCase,
  CanPredictTheWorldUseCase,
  ChooseWorldNicknameUseCase,
  GetWorldRankingUseCase,
  PredictTheWorldUseCase,
  ReportWorldNicknameUseCase,
  type WorldNicknameRepository,
  type WorldRankingQueries,
} from '@thelever-app/dilemmas';
import {
  AnswerDilemmaUseCase,
  ChangeProfileUseCase,
  AnswerRequestToComeBackUseCase,
  CancelRequestToComeBackUseCase,
  CheckRequestToComeBackUseCase,
  RequestToComeBackUseCase,
  ChangeRoomSettingsUseCase,
  ChangeRoundsUseCase,
  ChooseRoundDilemmaUseCase,
  ClearRoundDilemmaUseCase,
  ConnectPlayerUseCase,
  CreateRoomUseCase,
  type DilemmaCatalog,
  type DilemmaLikes,
  DisconnectConnectionsUseCase,
  DisconnectPlayerUseCase,
  ExpelPlayerUseCase,
  type GameRepository,
  type HistoryRepository,
  GetGameStateUseCase,
  GetRoomPreviewUseCase,
  GetRoomStateUseCase,
  type IdGenerator,
  JoinRoomUseCase,
  LeaveRoomUseCase,
  ReportDilemmaUseCase,
  ReportNicknameUseCase,
  MoveOnUseCase,
  GetReadyToMoveOnUseCase,
  ReactUseCase,
  LikeDilemmaUseCase,
  UnlikeDilemmaUseCase,
  StartRematchUseCase,
  RestartGameUseCase,
  RevealEarlyUseCase,
  RunOutRoundUseCase,
  SkipDilemmaUseCase,
  type Clock,
  type ExplorationSlots,
  type PlayerNotifier,
  type Randomness,
  type RoomRepository,
  type SealProvider,
  type Usage,
  SearchDilemmasUseCase,
  StartGameUseCase,
  SendGameUseCase,
  GoOnTomorrowUseCase,
  GetSentGameUseCase,
  ClaimNicknameUseCase,
  AnswerSentDilemmaUseCase,
  ReportSentDilemmaUseCase,
  SkipSentDilemmaUseCase,
  LikeSentDilemmaUseCase,
  RecordSentGameShareUseCase,
  SearchDilemmasToSendUseCase,
  GetSentGamePreviewUseCase,
  ListYourSentGamesUseCase,
  LetGoOfNicknameUseCase,
  SitOutUseCase,
  PlayAgainUseCase,
  StopWaitingUseCase,
  WaitAgainUseCase,
  DeleteSentGameUseCase,
  CloseNowUseCase,
  type LinkIdGenerator,
  type SentGameRepository,
  AnswerLeagueDayUseCase,
  PredictLeagueDayUseCase,
  BringBackToLeagueUseCase,
  FoundLeagueUseCase,
  GetLeaguePreviewUseCase,
  GetLeagueUseCase,
  JoinLeagueUseCase,
  type LeagueDayRepository,
  type LeagueRepository,
  LeaveLeagueUseCase,
  RestInLeagueUseCase,
  ChangeLeagueProfileUseCase,
  ListYourLeaguesUseCase,
  RecordLeagueReminderUseCase,
  ReportLeagueDilemmaUseCase,
  LikeLeagueDilemmaUseCase,
  TakeOutOfLeagueUseCase,
} from '@thelever-app/game';
import { CachedDilemmaCatalog } from '@thelever-app/game/cache';
import {
  DilemmasDailyDilemmas,
  ModerationDilemmaReports,
  ModerationNicknameReports,
  PublishedDilemmasCatalog,
} from '@thelever-app/integrations/game';
import { ModerationWorldNicknameReports } from '@thelever-app/integrations/dilemmas';
import type {
  ReceiveDilemmaReport,
  ReceiveNicknameReport,
} from '@thelever-app/moderation/published';
import type { RoundUseCases } from '../rooms/sockets/round-commands.ts';
import type { LobbyUseCases } from '../rooms/sockets/lobby-commands.ts';

/** The dilemmas Game plays with, read through what Dilemmas publishes. */
export function dilemmaCatalog(
  dilemmaRepository: DilemmaRepository,
  dilemmaQueries: DilemmaQueries,
): DilemmaCatalog {
  // Every connect and every answer reads the dilemmas played: once per instance is enough.
  return new CachedDilemmaCatalog(
    new PublishedDilemmasCatalog(
      new GetDilemmasUseCase(dilemmaRepository),
      new SearchCatalogUseCase(dilemmaQueries),
      new FindCandidatesUseCase(dilemmaQueries),
      new LikeableFromCatalogUseCase(dilemmaRepository),
    ),
  );
}

/** What the queries of Game read from. */
export interface GameQueriesDependencies {
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly catalog: DilemmaCatalog;
  /** The likes, which the reveal tells each player of. */
  readonly likes: DilemmaLikes;
  /** The sent games: the end of a game shows the one the group goes on with tomorrow. */
  readonly sentGameRepository: SentGameRepository;
  /** The preview suggests an avatar at random. */
  readonly randomness: Randomness;
  /** The preview shows only an open room. */
  readonly clock: Clock;
}

/** The queries of Game: they change nothing, so they notify no one. */
export interface GameQueries {
  readonly getRoomState: GetRoomStateUseCase;
  readonly getGameState: GetGameStateUseCase;
  readonly getRoomPreview: GetRoomPreviewUseCase;
  readonly searchDilemmas: SearchDilemmasUseCase;
}

export function gameQueries({
  roomRepository,
  gameRepository,
  sentGameRepository,
  catalog,
  likes,
  randomness,
  clock,
}: GameQueriesDependencies): GameQueries {
  return {
    getRoomState: new GetRoomStateUseCase(roomRepository, catalog),
    getGameState: new GetGameStateUseCase(
      roomRepository,
      gameRepository,
      catalog,
      likes,
      sentGameRepository,
    ),
    getRoomPreview: new GetRoomPreviewUseCase(roomRepository, randomness, clock),
    searchDilemmas: new SearchDilemmasUseCase(roomRepository, catalog),
  };
}

/** What the commands of Game need, besides what the queries read from. */
export interface GameCommandsDependencies extends GameQueriesDependencies {
  readonly notifier: PlayerNotifier;
  /** Who each identity was in the games of a room it leaves for good, for the history. */
  readonly history: HistoryRepository;
  /** Where the facts of use go, for the product analytics. */
  readonly usage: Usage;
  readonly idGenerator: IdGenerator;
  /** The id of the game for tomorrow is the only key to it. */
  readonly linkIdGenerator: LinkIdGenerator;
  /** The seal of each player, from their first access: whether they are under 18 and their consent. */
  readonly sealProvider: SealProvider;
  /** How Moderation receives the reports the players make. */
  readonly moderation: {
    readonly receiveDilemmaReport: ReceiveDilemmaReport;
    readonly receiveNicknameReport: ReceiveNicknameReport;
  };
}

/**
 * How many dilemmas in exploration a game keeps room for: 2 slots from 6 random rounds and 3 from
 * 11. The thresholds of exploration and moderation set them; they change here, not in
 * the rules of the game.
 */
const EXPLORATION_SLOTS: ExplorationSlots = [
  { fromRandomRounds: 6, slots: 2 },
  { fromRandomRounds: 11, slots: 3 },
];

/**
 * How many candidates each round of a game draws its dilemma from, at most: enough to space them,
 * never the whole catalog. A setting, as the exploration slots are.
 */
const CANDIDATES_PER_ROUND = 3;

/** The commands of Game: each one changes a room or a game and notifies its players. */
export interface GameCommands extends LobbyUseCases, RoundUseCases {
  readonly createRoom: CreateRoomUseCase;
  readonly joinRoom: JoinRoomUseCase;
  readonly requestToComeBack: RequestToComeBackUseCase;
  readonly checkRequestToComeBack: CheckRequestToComeBackUseCase;
  readonly cancelRequestToComeBack: CancelRequestToComeBackUseCase;
  readonly connectPlayer: ConnectPlayerUseCase;
  readonly disconnectPlayer: DisconnectPlayerUseCase;
  readonly disconnectConnections: DisconnectConnectionsUseCase;
  readonly answerDilemma: AnswerDilemmaUseCase;
  readonly runOutRound: RunOutRoundUseCase;
  readonly leaveRoom: LeaveRoomUseCase;
  readonly reportDilemma: ReportDilemmaUseCase;
  readonly reportNickname: ReportNicknameUseCase;
  readonly skipDilemma: SkipDilemmaUseCase;
  readonly goOnTomorrow: GoOnTomorrowUseCase;
}

export function gameCommands({
  roomRepository,
  gameRepository,
  sentGameRepository,
  catalog,
  likes,
  notifier,
  idGenerator,
  linkIdGenerator,
  randomness,
  clock,
  sealProvider,
  moderation,
  usage,
  history,
}: GameCommandsDependencies): GameCommands {
  return {
    goOnTomorrow: new GoOnTomorrowUseCase(
      {
        roomRepository,
        gameRepository,
        sentGameRepository,
        dilemmaCatalog: catalog,
        notifier,
        idGenerator,
        linkIdGenerator,
        randomness,
        clock,
        usage,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
    ),
    createRoom: new CreateRoomUseCase(
      roomRepository,
      catalog,
      idGenerator,
      randomness,
      clock,
      sealProvider,
      usage,
    ),
    joinRoom: new JoinRoomUseCase(
      {
        sealProvider,
        roomRepository,
        gameRepository,
        notifier,
        idGenerator,
        randomness,
        clock,
      },
      usage,
    ),
    requestToComeBack: new RequestToComeBackUseCase(roomRepository, notifier, clock),
    checkRequestToComeBack: new CheckRequestToComeBackUseCase(
      roomRepository,
      gameRepository,
      clock,
    ),
    cancelRequestToComeBack: new CancelRequestToComeBackUseCase(roomRepository, notifier),
    answerRequestToComeBack: new AnswerRequestToComeBackUseCase({
      roomRepository,
      gameRepository,
      notifier,
      idGenerator,
      randomness,
      clock,
      sealProvider,
    }),
    connectPlayer: new ConnectPlayerUseCase(roomRepository, notifier, idGenerator, clock),
    disconnectPlayer: new DisconnectPlayerUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      usage,
      randomness,
    ),
    disconnectConnections: new DisconnectConnectionsUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      usage,
      randomness,
    ),
    changeProfile: new ChangeProfileUseCase(roomRepository, notifier),
    changeSettings: new ChangeRoomSettingsUseCase(roomRepository, notifier),
    changeRounds: new ChangeRoundsUseCase(roomRepository, notifier),
    chooseRoundDilemma: new ChooseRoundDilemmaUseCase(roomRepository, catalog, notifier),
    clearRoundDilemma: new ClearRoundDilemmaUseCase(roomRepository, notifier),
    expelPlayer: new ExpelPlayerUseCase(roomRepository, notifier, history),
    startGame: new StartGameUseCase(
      {
        roomRepository,
        gameRepository,
        dilemmaCatalog: catalog,
        notifier,
        idGenerator,
        randomness,
        clock,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
      usage,
    ),
    answerDilemma: new AnswerDilemmaUseCase({
      roomRepository,
      gameRepository,
      notifier,
      sealProvider,
      dilemmaCatalog: catalog,
      clock,
    }),
    revealEarly: new RevealEarlyUseCase(roomRepository, gameRepository, notifier, clock),
    moveOn: new MoveOnUseCase(roomRepository, gameRepository, notifier, clock, usage, randomness),
    getReadyToMoveOn: new GetReadyToMoveOnUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      usage,
      randomness,
    ),
    react: new ReactUseCase({ roomRepository, gameRepository, sealProvider, notifier }),
    likeDilemma: new LikeDilemmaUseCase({
      roomRepository,
      gameRepository,
      likes,
      sealProvider,
      notifier,
      clock,
    }),
    unlikeDilemma: new UnlikeDilemmaUseCase({ roomRepository, gameRepository, likes, notifier }),
    startRematch: new StartRematchUseCase(roomRepository, gameRepository, notifier, history),
    restartGame: new RestartGameUseCase(roomRepository, gameRepository, notifier, clock),
    runOutRound: new RunOutRoundUseCase(roomRepository, gameRepository, notifier, clock),
    leaveRoom: new LeaveRoomUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      usage,
      randomness,
    ),
    skipDilemma: new SkipDilemmaUseCase({ roomRepository, gameRepository, notifier, clock }),
    reportDilemma: new ReportDilemmaUseCase({
      roomRepository,
      gameRepository,
      reports: new ModerationDilemmaReports(moderation.receiveDilemmaReport),
      notifier,
      clock,
    }),
    reportNickname: new ReportNicknameUseCase({
      roomRepository,
      reports: new ModerationNicknameReports(moderation.receiveNicknameReport),
      clock,
    }),
  };
}

/** What the use cases of the sent games need. */
export interface SentGameDependencies {
  readonly sentGameRepository: SentGameRepository;
  readonly catalog: DilemmaCatalog;
  readonly likes: DilemmaLikes;
  readonly sealProvider: SealProvider;
  readonly idGenerator: IdGenerator;
  readonly linkIdGenerator: LinkIdGenerator;
  readonly randomness: Randomness;
  readonly clock: Clock;
  readonly usage: Usage;
  readonly moderation: { readonly receiveDilemmaReport: ReceiveDilemmaReport };
}

/** The use cases of the sent games (glossary, «Partida enviada»): no room, so nobody to notify. */
export function sentGameUseCases({
  sentGameRepository: repository,
  catalog,
  likes,
  sealProvider,
  idGenerator,
  linkIdGenerator,
  randomness,
  clock,
  usage,
  moderation,
}: SentGameDependencies): SentGameUseCases {
  return {
    sendGame: new SendGameUseCase(
      {
        repository,
        dilemmaCatalog: catalog,
        sealProvider,
        idGenerator,
        linkIdGenerator,
        randomness,
        clock,
        usage,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
    ),
    getSentGame: new GetSentGameUseCase({
      repository,
      dilemmaCatalog: catalog,
      likes,
      sealProvider,
      clock,
    }),
    claimNickname: new ClaimNicknameUseCase(repository, sealProvider, usage),
    answerSentDilemma: new AnswerSentDilemmaUseCase(repository, sealProvider, clock, usage),
    reportSentDilemma: new ReportSentDilemmaUseCase(
      repository,
      new ModerationDilemmaReports(moderation.receiveDilemmaReport),
      clock,
    ),
    skipSentDilemma: new SkipSentDilemmaUseCase(repository, clock, usage),
    likeSentDilemma: new LikeSentDilemmaUseCase(repository, likes, sealProvider, clock),
    recordSentGameShare: new RecordSentGameShareUseCase(repository, usage),
    searchDilemmasToSend: new SearchDilemmasToSendUseCase(catalog, sealProvider),
    getSentGamePreview: new GetSentGamePreviewUseCase(repository, clock),
    listYourSentGames: new ListYourSentGamesUseCase(repository, clock),
    letGoOfNickname: new LetGoOfNicknameUseCase(repository, clock),
    sitOut: new SitOutUseCase(repository, clock, usage),
    playAgain: new PlayAgainUseCase(repository, clock),
    stopWaiting: new StopWaitingUseCase(repository, clock, usage),
    waitAgain: new WaitAgainUseCase(repository, clock),
    deleteSentGame: new DeleteSentGameUseCase(repository, clock),
    closeNow: new CloseNowUseCase(repository, clock, usage),
  };
}

/** What the daily dilemmas and the leagues need. */
export interface LeagueDependencies {
  readonly dilemmaRepository: DilemmaRepository;
  readonly worldResults: WorldResultRepository;
  readonly dailySchedule: DailySchedule;
  readonly dailyVotes: DailyVoteRepository;
  readonly dailyReminders: DailyReminderRepository;
  /** The weekly world ranking and the world nicknames it shows. */
  readonly worldRanking: WorldRankingQueries;
  readonly worldNicknames: WorldNicknameRepository;
  readonly leagueRepository: LeagueRepository;
  readonly leagueDayRepository: LeagueDayRepository;
  /** The likes, which the reveal of a day of a league tells each member of. */
  readonly likes: DilemmaLikes;
  readonly sealProvider: SealProvider;
  readonly idGenerator: IdGenerator;
  readonly linkIdGenerator: LinkIdGenerator;
  readonly clock: Clock;
  readonly usage: Usage;
  readonly moderation: {
    readonly receiveDilemmaReport: ReceiveDilemmaReport;
    readonly receiveNicknameReport: ReceiveNicknameReport;
  };
}

/** The use cases of the daily dilemmas of Dilemas, which the leagues play too. */
export interface DailyDilemmaUseCases {
  readonly getDailyDilemmas: GetDailyDilemmasUseCase;
  readonly castDailyVote: CastDailyVoteUseCase;
  /** The daily reminder, which the first vote offers and the settings turn on and off. */
  readonly getDailyReminder: GetDailyReminderUseCase;
  readonly turnOnDailyReminder: TurnOnDailyReminderUseCase;
  readonly turnOffDailyReminder: TurnOffDailyReminderUseCase;
  readonly recordDailyReminderOpened: RecordDailyReminderOpenedUseCase;
  /** The first answer in a league offers it too, and each one makes it follow the device. */
  readonly offerDailyReminder: OfferDailyReminderUseCase;
  /** The world ranking (glossary, «Clasificación mundial»), and predicting the world from a league. */
  readonly getWorldRanking: GetWorldRankingUseCase;
  readonly chooseWorldNickname: ChooseWorldNicknameUseCase;
  readonly reportWorldNickname: ReportWorldNicknameUseCase;
  readonly canPredictTheWorld: CanPredictTheWorldUseCase;
  readonly predictTheWorld: PredictTheWorldUseCase;
}

/**
 * The use cases of the daily dilemmas, alone, and of the leagues (glossary, «Liga»), which play
 * them with the votes of the day Dilemas keeps.
 */
export function leagueUseCases({
  dilemmaRepository,
  worldResults,
  dailySchedule,
  dailyVotes,
  dailyReminders,
  worldRanking,
  worldNicknames,
  leagueRepository: leagues,
  leagueDayRepository: days,
  likes,
  sealProvider,
  idGenerator,
  linkIdGenerator,
  clock,
  usage,
  moderation,
}: LeagueDependencies): { readonly daily: DailyDilemmaUseCases; readonly leagues: LeagueUseCases } {
  const castDailyVote = new CastDailyVoteUseCase(
    dilemmaRepository,
    dailySchedule,
    dailyVotes,
    worldResults,
    clock,
    dailyReminders,
  );
  const dailyDilemmas = new DilemmasDailyDilemmas({
    findScheduled: new FindScheduledDailyDilemmaUseCase(dilemmaRepository, dailySchedule),
    findVote: new FindDailyVoteUseCase(dailyVotes),
    read: new ReadDailyDilemmaUseCase(dilemmaRepository),
    cast: castDailyVote,
  });
  return {
    daily: {
      getDailyDilemmas: new GetDailyDilemmasUseCase(
        dilemmaRepository,
        dailySchedule,
        dailyVotes,
        worldResults,
        clock,
      ),
      castDailyVote,
      getDailyReminder: new GetDailyReminderUseCase(dailyReminders),
      turnOnDailyReminder: new TurnOnDailyReminderUseCase(dailyReminders),
      turnOffDailyReminder: new TurnOffDailyReminderUseCase(dailyReminders),
      recordDailyReminderOpened: new RecordDailyReminderOpenedUseCase(dailyReminders),
      offerDailyReminder: new OfferDailyReminderUseCase(dailyReminders),
      getWorldRanking: new GetWorldRankingUseCase(
        worldRanking,
        worldNicknames,
        dailyVotes,
        dilemmaRepository,
        worldResults,
        clock,
      ),
      chooseWorldNickname: new ChooseWorldNicknameUseCase(worldNicknames, idGenerator),
      reportWorldNickname: new ReportWorldNicknameUseCase(
        worldNicknames,
        new ModerationWorldNicknameReports(moderation.receiveNicknameReport),
        clock,
      ),
      canPredictTheWorld: new CanPredictTheWorldUseCase(dailyVotes, clock),
      predictTheWorld: new PredictTheWorldUseCase(dilemmaRepository, dailyVotes, clock),
    },
    leagues: {
      foundLeague: new FoundLeagueUseCase(
        leagues,
        linkIdGenerator,
        idGenerator,
        clock,
        sealProvider,
        usage,
      ),
      joinLeague: new JoinLeagueUseCase(leagues, idGenerator, clock, sealProvider, usage),
      getLeague: new GetLeagueUseCase(leagues, days, dailyDilemmas, clock, likes),
      likeLeagueDilemma: new LikeLeagueDilemmaUseCase(leagues, days, likes, sealProvider, clock),
      getLeaguePreview: new GetLeaguePreviewUseCase(leagues, sealProvider),
      answerLeagueDay: new AnswerLeagueDayUseCase(
        leagues,
        days,
        dailyDilemmas,
        clock,
        sealProvider,
        usage,
      ),
      predictLeagueDay: new PredictLeagueDayUseCase(leagues, days, clock),
      leaveLeague: new LeaveLeagueUseCase(leagues, days, clock, usage),
      changeLeagueProfile: new ChangeLeagueProfileUseCase(leagues),
      restInLeague: new RestInLeagueUseCase(leagues),
      takeOutOfLeague: new TakeOutOfLeagueUseCase(leagues, usage),
      bringBackToLeague: new BringBackToLeagueUseCase(leagues, usage),
      recordLeagueReminder: new RecordLeagueReminderUseCase(leagues, usage),
      reportLeagueDilemma: new ReportLeagueDilemmaUseCase(
        leagues,
        days,
        dailyDilemmas,
        clock,
        new ModerationDilemmaReports(moderation.receiveDilemmaReport),
      ),
      listYourLeagues: new ListYourLeaguesUseCase(leagues, days, dailyDilemmas, clock),
    },
  };
}
