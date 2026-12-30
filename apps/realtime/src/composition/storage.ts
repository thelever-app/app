import type { AnalyticsEventRepository } from '@thelever-app/analytics';
import { InMemoryAnalyticsEventRepository } from '@thelever-app/analytics/in-memory';
import type {
  AcceptanceRepository,
  AnalyticsObjectionRepository,
  ResearchConsentRepository,
} from '@thelever-app/consent';
import type { FeedbackRepository } from '@thelever-app/feedback';
import { InMemoryFeedbackRepository } from '@thelever-app/feedback/in-memory';
import {
  InMemoryAcceptanceRepository,
  InMemoryAnalyticsObjectionRepository,
  InMemoryResearchConsentRepository,
} from '@thelever-app/consent/in-memory';
import {
  type DatabaseClient,
  inTransaction,
  PostgresAcceptanceRepository,
  PostgresGateLog,
  PostgresResearchConsentRepository,
  PostgresResearchRecords,
  PostgresAnalyticsEventRepository,
  PostgresAnalyticsObjectionRepository,
  PostgresAccountRepository,
  PostgresBlockedCreators,
  PostgresFeedbackRepository,
  PostgresHistoryRepository,
  PostgresDataDeletionRepository,
  PostgresIssueRepository,
  PostgresModerationNoticeRepository,
  PostgresOutbox,
  PostgresFirstAccessRepository,
  PostgresDilemmaLikes,
  PostgresCatalogQueries,
  PostgresDilemmaQueries,
  PostgresDilemmaRepository,
  PostgresDilemmaPlays,
  PostgresGameRepository,
  PostgresPlayerNotifier,
  PostgresRoomRepository,
  PostgresSentGameRepository,
  PostgresLeagueRepository,
  PostgresLeagueDayRepository,
  PostgresDailySchedule,
  PostgresDailyReminderRepository,
  PostgresDailyRequests,
  PostgresDailyVoteRepository,
  PostgresWorldNicknameRepository,
  PostgresWorldPointsRepository,
  PostgresWorldResultRepository,
  type openListenClient,
} from '@thelever-app/db';
import type {
  BlockedCreators,
  DailySchedule,
  DailyReminderRepository,
  DailyRequests,
  DailyVoteRepository,
  CatalogQueries,
  DilemmaQueries,
  DilemmaRepository,
  WorldNicknameRepository,
  WorldPointsRepository,
  WorldRankingQueries,
  WorldResultRepository,
} from '@thelever-app/dilemmas';
import { isCurated } from '@thelever-app/dilemmas';
import {
  InMemoryBlockedCreators,
  InMemoryDailySchedule,
  InMemoryDailyReminderRepository,
  InMemoryDailyRequests,
  InMemoryDailyVoteRepository,
  InMemoryCatalogQueries,
  InMemoryDilemmaRepository,
  InMemoryWorldNicknameRepository,
  InMemoryWorldPointsRepository,
  InMemoryWorldResultRepository,
} from '@thelever-app/dilemmas/in-memory';
import type { ScheduledDailyDilemma } from '@thelever-app/dilemmas';
import { loadSeedDilemmas } from '@thelever-app/dilemmas/seed';
import type {
  DilemmaLikes,
  GameRepository,
  HistoryRepository,
  PlayerNotifier,
  DilemmaPlayQueries,
  LeagueDayRepository,
  LeagueRepository,
  RoomRepository,
  SentGameRepository,
} from '@thelever-app/game';
import {
  InMemoryDilemmaLikes,
  InMemoryDilemmaPlays,
  InMemoryGameRepository,
  InMemoryRoomRepository,
  InMemoryLeagueDayRepository,
  InMemoryLeagueRepository,
  InMemorySentGameRepository,
  InMemoryHistoryRepository,
} from '@thelever-app/game/in-memory';
import type {
  AccountRepository,
  DataDeletionRepository,
  FirstAccessRepository,
} from '@thelever-app/identity';
import {
  InMemoryAccountRepository,
  InMemoryDataDeletionRepository,
  InMemoryFirstAccessRepository,
} from '@thelever-app/identity/in-memory';
import type { IssueRepository, ModerationNoticeRepository, Outbox } from '@thelever-app/moderation';
import {
  InMemoryIssueRepository,
  InMemoryModerationNoticeRepository,
  InMemoryOutbox,
} from '@thelever-app/moderation/in-memory';
import type { GateLog, ResearchRecords } from '@thelever-app/research';
import { InMemoryGateLog, InMemoryResearchRecords } from '@thelever-app/research/in-memory';
import type { RunCommand } from '../rooms/run-command.ts';
import { playedDilemmas } from './my-dilemmas.ts';
import type { SocketNotifier } from '../rooms/sockets/socket-notifier.ts';

/** Where rooms, games and dilemmas live. */
export type Storage =
  /** In the memory of this instance, with the seed dilemmas: for the tests that need no database. */
  | { readonly kind: 'memory' }
  /** In PostgreSQL, shared by every instance, which tell each other what happens (ADR 0003). */
  | SharedStorage;

export interface SharedStorage {
  readonly kind: 'postgres';
  readonly db: DatabaseClient;
  readonly openListenClient: () => ReturnType<typeof openListenClient>;
  readonly instanceId: string;
  /** How often this instance gives a sign of life and looks for instances that died. */
  readonly beatEveryMs: number;
  /** How long without a sign before an instance is taken for dead and its connections closed. */
  readonly silentAfterMs: number;
}

/** The adapters behind the ports of the storage, and how a command runs on it. */
export interface StorageAdapters {
  readonly dilemmaRepository: DilemmaRepository;
  readonly dilemmaQueries: DilemmaQueries;
  /** The catalog a player explores, in order and by pages. */
  readonly catalogQueries: CatalogQueries;
  readonly worldResults: WorldResultRepository;
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  /** What the private dilemmas played in the games add up to, which outlives the rooms. */
  readonly dilemmaPlays: DilemmaPlayQueries;
  /** The sent games, which have no room. */
  readonly sentGameRepository: SentGameRepository;
  /** The leagues and their days. */
  readonly leagueRepository: LeagueRepository;
  readonly leagueDayRepository: LeagueDayRepository;
  /** The lists of daily dilemmas and the votes of the day. */
  readonly dailySchedule: DailySchedule;
  readonly dailyVotes: DailyVoteRepository;
  /** The daily reminder of each identity, once offered. */
  readonly dailyReminders: DailyReminderRepository;
  /** How many previews and saves of dilemmas each identity asked for today, for the daily limit. */
  readonly dailyRequests: DailyRequests;
  /** The players the curation team blocked from creating dilemmas. */
  readonly blockedCreators: BlockedCreators;
  /** The world points of each day and the weekly world ranking they add up to. */
  readonly worldPoints: WorldPointsRepository;
  readonly worldRanking: WorldRankingQueries;
  /** The nickname and avatar each player goes by in the world ranking. */
  readonly worldNicknames: WorldNicknameRepository;
  /** The likes, which outlive the rooms. */
  readonly likes: DilemmaLikes;
  /** The first access of each identity, which outlives the rooms too. */
  readonly firstAccesses: FirstAccessRepository;
  /** The legal documents each identity accepted. */
  readonly acceptances: AcceptanceRepository;
  /** What each identity answered about the use of its games in research. */
  readonly researchConsents: ResearchConsentRepository;
  /** The research dataset, where the room server only adds the votes given alone. */
  readonly researchRecords: ResearchRecords;
  readonly gateLog: GateLog;
  /** Who objects to product analytics. */
  readonly analyticsObjections: AnalyticsObjectionRepository;
  /** The facts of use of each identity. */
  readonly analyticsEvents: AnalyticsEventRepository;
  /** What each identity told the team. */
  readonly feedback: FeedbackRepository;
  /** The deletions the deletion job does, and does again after a restore. */
  readonly dataDeletions: DataDeletionRepository;
  readonly accounts: AccountRepository;
  /** The games of the history of each account, and which identity each player of a game was. */
  readonly history: HistoryRepository;
  /** The issues of Moderation, with the reports and notices of each content. */
  readonly issues: IssueRepository;
  /** What the issues still have to tell the moderation repository, which the job sends. */
  readonly outbox: Outbox;
  /** The decisions that wait for each player to open the app. */
  readonly moderationNotices: ModerationNoticeRepository;
  /**
   * The notifier the use cases get, given the sockets of this instance: in memory, those sockets;
   * in PostgreSQL, every instance, which deliver to their own sockets what it publishes.
   */
  readonly notifierFor: (sockets: SocketNotifier) => PlayerNotifier;
  readonly runCommand: RunCommand;
}

export async function adaptersFor(storage: Storage): Promise<StorageAdapters> {
  if (storage.kind === 'memory') {
    const dilemmaRepository = new InMemoryDilemmaRepository();
    const seeds = await loadSeedDilemmas(dilemmaRepository);
    const dailySchedule = new InMemoryDailySchedule();
    await dailySchedule.replace(await seedSchedule(dilemmaRepository, seeds, new Date()));
    const leagueDayRepository = new InMemoryLeagueDayRepository();
    const worldPoints = new InMemoryWorldPointsRepository();
    const dilemmaPlays = new InMemoryDilemmaPlays();
    const gameRepository = new InMemoryGameRepository(dilemmaPlays);
    const likes = new InMemoryDilemmaLikes(isCurated);
    return {
      dilemmaRepository,
      dilemmaQueries: dilemmaRepository,
      catalogQueries: new InMemoryCatalogQueries(
        dilemmaRepository,
        playedDilemmas({ dilemmaPlays, likes }),
      ),
      worldResults: new InMemoryWorldResultRepository(
        async (id) => (await dilemmaRepository.findById(id))?.version,
      ),
      roomRepository: new InMemoryRoomRepository(),
      gameRepository,
      dilemmaPlays,
      sentGameRepository: new InMemorySentGameRepository(dilemmaPlays),
      leagueRepository: new InMemoryLeagueRepository(leagueDayRepository),
      leagueDayRepository,
      dailySchedule,
      dailyVotes: new InMemoryDailyVoteRepository(),
      dailyReminders: new InMemoryDailyReminderRepository(),
      dailyRequests: new InMemoryDailyRequests(),
      blockedCreators: new InMemoryBlockedCreators(),
      worldPoints,
      worldRanking: worldPoints,
      worldNicknames: new InMemoryWorldNicknameRepository(),
      likes,
      firstAccesses: new InMemoryFirstAccessRepository(),
      acceptances: new InMemoryAcceptanceRepository(),
      researchConsents: new InMemoryResearchConsentRepository(),
      researchRecords: new InMemoryResearchRecords(),
      gateLog: new InMemoryGateLog(),
      analyticsObjections: new InMemoryAnalyticsObjectionRepository(),
      analyticsEvents: new InMemoryAnalyticsEventRepository(),
      feedback: new InMemoryFeedbackRepository(),
      dataDeletions: new InMemoryDataDeletionRepository(),
      accounts: new InMemoryAccountRepository(),
      history: new InMemoryHistoryRepository(),
      issues: new InMemoryIssueRepository(),
      outbox: new InMemoryOutbox(),
      moderationNotices: new InMemoryModerationNoticeRepository(),
      notifierFor: (sockets) => sockets,
      runCommand: (command) => command(),
    };
  }
  // The dilemmas are loaded by the catalog-import job, not by each instance.
  const { db, instanceId } = storage;
  return {
    dilemmaRepository: new PostgresDilemmaRepository(db),
    dilemmaQueries: new PostgresDilemmaQueries(db),
    catalogQueries: new PostgresCatalogQueries(db),
    worldResults: new PostgresWorldResultRepository(db),
    roomRepository: new PostgresRoomRepository(db, instanceId),
    gameRepository: new PostgresGameRepository(db),
    dilemmaPlays: new PostgresDilemmaPlays(db),
    sentGameRepository: new PostgresSentGameRepository(db),
    leagueRepository: new PostgresLeagueRepository(db),
    leagueDayRepository: new PostgresLeagueDayRepository(db),
    dailySchedule: new PostgresDailySchedule(db),
    dailyVotes: new PostgresDailyVoteRepository(db),
    dailyReminders: new PostgresDailyReminderRepository(db),
    dailyRequests: new PostgresDailyRequests(db),
    blockedCreators: new PostgresBlockedCreators(db),
    worldPoints: new PostgresWorldPointsRepository(db),
    worldRanking: new PostgresWorldPointsRepository(db),
    worldNicknames: new PostgresWorldNicknameRepository(db),
    likes: new PostgresDilemmaLikes(db, isCurated),
    firstAccesses: new PostgresFirstAccessRepository(db),
    acceptances: new PostgresAcceptanceRepository(db),
    researchConsents: new PostgresResearchConsentRepository(db),
    researchRecords: new PostgresResearchRecords(db),
    gateLog: new PostgresGateLog(db),
    analyticsObjections: new PostgresAnalyticsObjectionRepository(db),
    analyticsEvents: new PostgresAnalyticsEventRepository(db),
    feedback: new PostgresFeedbackRepository(db),
    dataDeletions: new PostgresDataDeletionRepository(db),
    accounts: new PostgresAccountRepository(db),
    history: new PostgresHistoryRepository(db),
    issues: new PostgresIssueRepository(db),
    outbox: new PostgresOutbox(db),
    moderationNotices: new PostgresModerationNoticeRepository(db),
    notifierFor: () => new PostgresPlayerNotifier(db),
    runCommand: (command) => inTransaction(db, command),
  };
}

/** The days around today a room server in memory has daily dilemmas for, from yesterday on. */
const SEED_SCHEDULE_DAYS = 32;

/**
 * In memory, with no team to schedule them, the daily dilemmas are the seed dilemmas, in turns,
 * for each day around today, so the daily dilemma and the leagues can be played: classic those
 * suitable for minors, spicy the rest. The seeds have no reviewed arguments, which the catalog of
 * the team asks of a classic one.
 */
async function seedSchedule(
  dilemmas: InMemoryDilemmaRepository,
  seedIds: readonly string[],
  now: Date,
): Promise<ScheduledDailyDilemma[]> {
  const byAmbience = { classic: [] as string[], spicy: [] as string[] };
  for (const id of seedIds) {
    const dilemma = await dilemmas.findById(id);
    if (!dilemma || dilemma.translationOf || dilemma.compromising) continue;
    byAmbience[dilemma.isSuitableForMinors() ? 'classic' : 'spicy'].push(id);
  }
  const yesterday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1);
  return Array.from({ length: SEED_SCHEDULE_DAYS }, (_, index) => {
    const day = new Date(yesterday + index * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return (['classic', 'spicy'] as const).flatMap((ambience) => {
      const ids = byAmbience[ambience];
      const dilemmaId = ids[index % Math.max(ids.length, 1)];
      return dilemmaId ? [{ day, ambience, dilemmaId }] : [];
    });
  }).flat();
}
