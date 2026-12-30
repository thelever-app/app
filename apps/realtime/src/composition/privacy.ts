import { createHash } from 'node:crypto';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import {
  type AnalyticsEventRepository,
  EraseAnalyticsDataUseCase,
  ExportAnalyticsDataUseCase,
  RecordAnalyticsEventUseCase,
} from '@thelever-app/analytics';
import {
  type AcceptanceRepository,
  type AnalyticsObjectionRepository,
  EraseConsentDataUseCase,
  ExportConsentDataUseCase,
  GetConsentUseCase,
  ListResearchIdsUseCase,
  LiftAnalyticsObjectionUseCase,
  ObjectsToAnalyticsUseCase,
  ObjectToAnalyticsUseCase,
  type PublishedVersions,
  type ResearchConsentRepository,
  WithdrawDatasetConsentAgainUseCase,
  WithdrawGameConsentUseCase,
} from '@thelever-app/consent';
import {
  EraseFeedbackDataUseCase,
  ExportFeedbackDataUseCase,
  type FeedbackRepository,
} from '@thelever-app/feedback';
import {
  type BlockedCreators,
  EraseDilemmasDataUseCase,
  ExportDilemmasDataUseCase,
  ForgetDailyVotesOfUseCase,
  ForgetWorldRankingOfUseCase,
  type DailyReminderRepository,
  type DailyRequests,
  type DailyVoteRepository,
  type DilemmaRepository,
  type WorldNicknameRepository,
  type WorldPointsRepository,
  type WorldResultRepository,
} from '@thelever-app/dilemmas';
import {
  type DilemmaLikes,
  EraseGameDataUseCase,
  ExportLikesUseCase,
  ForgetLikesUseCase,
  type GameRepository,
  type PlayerNotifier,
  type RoomRepository,
  type SentGameRepository,
  type LeagueRepository,
  type LeagueDayRepository,
  ExportLeaguesUseCase,
  GetHistoryUseCase,
  type HistoryRepository,
  type Usage,
} from '@thelever-app/game';
import {
  CarryOutDataRequestUseCase,
  type AccountRepository,
  type DataDeletionRepository,
  DeletionsToEraseUseCase,
  ErasePersonalDataUseCase,
  ExportPersonalDataUseCase,
  type FirstAccessRepository,
  FirstAccessPersonalData,
  GetRequestCodeUseCase,
  LogDatasetConsentWithdrawalUseCase,
  LogGameConsentWithdrawalUseCase,
  type PersonalDataStore,
  RequestDataDeletionUseCase,
} from '@thelever-app/identity';
import { ObjectionsInConsent } from '@thelever-app/integrations/analytics';
import {
  AnalyticsEventsInAnalytics,
  DeletionLogInIdentity,
  GameDataInGame,
} from '@thelever-app/integrations/consent';
import { AnalyticsUsage } from '@thelever-app/integrations/game';
import {
  analyticsPersonalData,
  consentPersonalData,
  datasetConsentsOfIdentity,
  dilemmasPersonalData,
  feedbackPersonalData,
  GameDataOfIdentityInGame,
  gamePersonalData,
  historyPersonalData,
  leaguePersonalData,
  IdentitiesOfEmailInModeration,
  moderationPersonalData,
  researchPersonalData,
} from '@thelever-app/integrations/identity';
import {
  EraseModerationDataUseCase,
  ExportModerationDataUseCase,
  type IssueRepository,
  type ModerationNoticeRepository,
  SendersWithEmailUseCase,
} from '@thelever-app/moderation';
import { ExportResearchRecordsUseCase, type ResearchRecords } from '@thelever-app/research';
import { MeteredUsage } from '../telemetry/metered-usage.ts';
import { deleteDilemma } from './my-dilemmas.ts';

/** Every store of personal data, wherever the server and the jobs keep them. */
export interface PrivacyDependencies {
  readonly firstAccesses: FirstAccessRepository;
  readonly acceptances: AcceptanceRepository;
  readonly researchConsents: ResearchConsentRepository;
  /** The research dataset, which gives each player a copy of their records. */
  readonly researchRecords: ResearchRecords;
  readonly analyticsObjections: AnalyticsObjectionRepository;
  readonly analyticsEvents: AnalyticsEventRepository;
  /** What each player told the team, which goes with their data. */
  readonly feedback: FeedbackRepository;
  readonly dataDeletions: DataDeletionRepository;
  readonly accounts: AccountRepository;
  /** The history of the accounts, which forgets the nickname of a player whose data go. */
  readonly history: HistoryRepository;
  /** The dilemmas each player created, which go with their data. */
  readonly dilemmaRepository: DilemmaRepository;
  readonly worldResults: WorldResultRepository;
  readonly dailyVotes: DailyVoteRepository;
  readonly dailyReminders: DailyReminderRepository;
  /** What each player asked the automatic filter for today, which goes with their data. */
  readonly dailyRequests: DailyRequests;
  readonly blockedCreators: BlockedCreators;
  readonly worldPoints: WorldPointsRepository;
  readonly worldNicknames: WorldNicknameRepository;
  readonly likes: DilemmaLikes;
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  /** The sent games, where the member a device claimed is freed when its player's data go. */
  readonly sentGameRepository: SentGameRepository;
  /** The leagues and their days, which forget the member of a player whose data go. */
  readonly leagueRepository: LeagueRepository;
  readonly leagueDayRepository: LeagueDayRepository;
  readonly issues: IssueRepository;
  readonly moderationNotices: ModerationNoticeRepository;
  readonly notifier: PlayerNotifier;
  readonly idGenerator: { generate(): string };
  readonly clock: { now(): Date };
  readonly published: PublishedVersions;
}

/**
 * What the room server does of the rights of the players over their data: the code for requests
 * by email, withdrawing the game consent, objecting to product analytics and asking for the
 * deletion; and the product analytics, which the objection stops.
 */
export interface PrivacyUseCases {
  readonly getRequestCode: GetRequestCodeUseCase;
  readonly getConsent: GetConsentUseCase;
  readonly withdrawGameConsent: WithdrawGameConsentUseCase;
  readonly objectToAnalytics: ObjectToAnalyticsUseCase;
  readonly liftAnalyticsObjection: LiftAnalyticsObjectionUseCase;
  readonly objectsToAnalytics: ObjectsToAnalyticsUseCase;
  readonly recordAnalyticsEvent: RecordAnalyticsEventUseCase;
  /** What Game records of its use, as analytics events, those of the sent games also counted. */
  readonly usage: Usage;
  readonly requestDataDeletion: RequestDataDeletionUseCase;
}

/**
 * What the jobs do with the personal data stores: the deletion job deletes what the deletion log
 * asks for, and the job of the requests by email carries them out.
 */
export interface PersonalDataUseCases {
  readonly deletionsToErase: DeletionsToEraseUseCase;
  readonly erasePersonalData: ErasePersonalDataUseCase;
  readonly carryOutDataRequest: CarryOutDataRequestUseCase;
}

export function eraseGameDataOf({
  roomRepository,
  gameRepository,
  sentGameRepository,
  leagueRepository,
  leagueDayRepository,
  history,
  notifier,
  clock,
}: PrivacyDependencies): EraseGameDataUseCase {
  return new EraseGameDataUseCase(
    roomRepository,
    gameRepository,
    notifier,
    clock,
    new CryptoRandomness(),
    sentGameRepository,
    { leagues: leagueRepository, days: leagueDayRepository },
    history,
  );
}

export function privacyUseCases(dependencies: PrivacyDependencies): PrivacyUseCases {
  const { firstAccesses, acceptances, analyticsObjections, analyticsEvents, dataDeletions } =
    dependencies;
  const { idGenerator, clock, published } = dependencies;
  const objectsToAnalytics = new ObjectsToAnalyticsUseCase(analyticsObjections);
  const recordAnalyticsEvent = new RecordAnalyticsEventUseCase(
    analyticsEvents,
    new ObjectionsInConsent(objectsToAnalytics),
    idGenerator,
    clock,
  );
  return {
    getRequestCode: new GetRequestCodeUseCase(firstAccesses),
    getConsent: new GetConsentUseCase(acceptances, published),
    withdrawGameConsent: new WithdrawGameConsentUseCase(
      acceptances,
      published,
      clock,
      new GameDataInGame(
        eraseGameDataOf(dependencies),
        new ForgetDailyVotesOfUseCase(dependencies.dailyVotes),
        new ForgetWorldRankingOfUseCase(dependencies.worldPoints, dependencies.worldNicknames),
      ),
      deletionLogOf(dependencies),
    ),
    objectToAnalytics: new ObjectToAnalyticsUseCase(
      analyticsObjections,
      clock,
      new AnalyticsEventsInAnalytics(new EraseAnalyticsDataUseCase(analyticsEvents)),
    ),
    liftAnalyticsObjection: new LiftAnalyticsObjectionUseCase(analyticsObjections),
    objectsToAnalytics,
    recordAnalyticsEvent,
    usage: new MeteredUsage(new AnalyticsUsage(recordAnalyticsEvent, digestOfLink)),
    requestDataDeletion: new RequestDataDeletionUseCase(dataDeletions, idGenerator, clock),
  };
}

/** Where Consent keeps what is deleted, or withdrawn, again after a backup is restored. */
export function deletionLogOf({
  dataDeletions,
  idGenerator,
  clock,
}: Pick<PrivacyDependencies, 'dataDeletions' | 'idGenerator' | 'clock'>): DeletionLogInIdentity {
  return new DeletionLogInIdentity(
    new LogGameConsentWithdrawalUseCase(dataDeletions, idGenerator, clock),
    new LogDatasetConsentWithdrawalUseCase(dataDeletions, idGenerator, clock),
  );
}

/**
 * The personal data stores of every context and, the last, the user of Firebase Auth behind each
 * identity: until every store is done, the identity can still be named in the log.
 */
export function personalDataUseCases(
  dependencies: PrivacyDependencies,
  authUsers: PersonalDataStore,
): PersonalDataUseCases {
  const { firstAccesses, acceptances, analyticsObjections, analyticsEvents, dataDeletions } =
    dependencies;
  const { worldResults, dailyVotes, likes, issues, moderationNotices, idGenerator, clock } =
    dependencies;
  const { dailyReminders, worldPoints, worldNicknames, researchConsents } = dependencies;
  const eraseGameData = eraseGameDataOf(dependencies);
  const stores: PersonalDataStore[] = [
    new FirstAccessPersonalData(firstAccesses),
    // The rooms before the consents, as who plays or deletes a room takes them: the other way round,
    // the two could wait for each other.
    gamePersonalData(new ExportLikesUseCase(likes), eraseGameData, new ForgetLikesUseCase(likes)),
    consentPersonalData(
      new ExportConsentDataUseCase(acceptances, analyticsObjections, researchConsents),
      new EraseConsentDataUseCase(analyticsObjections, researchConsents, clock),
    ),
    researchPersonalData(
      new ListResearchIdsUseCase(researchConsents),
      new ExportResearchRecordsUseCase(dependencies.researchRecords),
    ),
    dilemmasPersonalData(
      new ExportDilemmasDataUseCase(
        worldResults,
        dailyVotes,
        dailyReminders,
        worldPoints,
        worldNicknames,
        dependencies.dilemmaRepository,
        dependencies.blockedCreators,
      ),
      new EraseDilemmasDataUseCase(
        worldResults,
        dailyVotes,
        dailyReminders,
        worldPoints,
        worldNicknames,
        deleteDilemma(dependencies),
        dependencies.dailyRequests,
        dependencies.blockedCreators,
      ),
    ),
    leaguePersonalData(
      new ExportLeaguesUseCase(dependencies.leagueRepository, dependencies.leagueDayRepository),
    ),
    historyPersonalData(new GetHistoryUseCase(dependencies.history)),
    moderationPersonalData(
      new ExportModerationDataUseCase({ issues, notices: moderationNotices }),
      new EraseModerationDataUseCase({ issues, notices: moderationNotices }),
    ),
    analyticsPersonalData(
      new ExportAnalyticsDataUseCase(analyticsEvents),
      new EraseAnalyticsDataUseCase(analyticsEvents),
    ),
    feedbackPersonalData(
      new ExportFeedbackDataUseCase(dependencies.feedback),
      new EraseFeedbackDataUseCase(dependencies.feedback),
    ),
    authUsers,
  ];
  return {
    deletionsToErase: new DeletionsToEraseUseCase(dataDeletions),
    erasePersonalData: new ErasePersonalDataUseCase(
      dataDeletions,
      stores,
      new GameDataOfIdentityInGame(eraseGameData),
      clock,
      dependencies.accounts,
      datasetConsentsOfIdentity(new WithdrawDatasetConsentAgainUseCase(researchConsents)),
    ),
    carryOutDataRequest: new CarryOutDataRequestUseCase({
      firstAccesses,
      identitiesOfEmail: new IdentitiesOfEmailInModeration(new SendersWithEmailUseCase(issues)),
      requestDeletion: new RequestDataDeletionUseCase(dataDeletions, idGenerator, clock),
      exportData: new ExportPersonalDataUseCase(stores, dependencies.accounts),
    }),
  };
}

/** A digest of the id of the link to a sent game, for the analytics: it never opens the game. */
function digestOfLink(sentGameId: string): string {
  return createHash('sha256').update(sentGameId).digest('base64url');
}
