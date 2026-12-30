import { PUBLISHED_VERSIONS } from '@thelever-app/consent';
import {
  type DatabaseClient,
  PostgresAcceptanceRepository,
  PostgresResearchConsentRepository,
  PostgresResearchRecords,
  PostgresAnalyticsEventRepository,
  PostgresAnalyticsObjectionRepository,
  PostgresAccountRepository,
  PostgresBlockedCreators,
  PostgresDataDeletionRepository,
  PostgresDilemmaLikes,
  PostgresFeedbackRepository,
  PostgresDilemmaRepository,
  PostgresFirstAccessRepository,
  PostgresGameRepository,
  PostgresHistoryRepository,
  PostgresIssueRepository,
  PostgresModerationNoticeRepository,
  PostgresPlayerNotifier,
  PostgresRoomRepository,
  PostgresSentGameRepository,
  PostgresLeagueRepository,
  PostgresLeagueDayRepository,
  PostgresDailyReminderRepository,
  PostgresDailyRequests,
  PostgresDailyVoteRepository,
  PostgresWorldNicknameRepository,
  PostgresWorldPointsRepository,
  PostgresWorldResultRepository,
} from '@thelever-app/db';
import type { PrivacyDependencies } from '../composition/privacy.ts';
import { RandomIdGenerator } from '../rooms/random-id-generator.ts';
import { SystemClock } from '../rooms/system-clock.ts';

/**
 * Every store of personal data in PostgreSQL, for a job. It serves no connection: the room
 * repository never saves one under its name, and what changes in a room reaches its players
 * through the other instances, as the notifier publishes it.
 */
export function privacyDependenciesIn(db: DatabaseClient, jobName: string): PrivacyDependencies {
  return {
    firstAccesses: new PostgresFirstAccessRepository(db),
    acceptances: new PostgresAcceptanceRepository(db),
    researchConsents: new PostgresResearchConsentRepository(db),
    researchRecords: new PostgresResearchRecords(db),
    analyticsObjections: new PostgresAnalyticsObjectionRepository(db),
    analyticsEvents: new PostgresAnalyticsEventRepository(db),
    feedback: new PostgresFeedbackRepository(db),
    dataDeletions: new PostgresDataDeletionRepository(db),
    accounts: new PostgresAccountRepository(db),
    history: new PostgresHistoryRepository(db),
    dilemmaRepository: new PostgresDilemmaRepository(db),
    worldResults: new PostgresWorldResultRepository(db),
    dailyVotes: new PostgresDailyVoteRepository(db),
    dailyReminders: new PostgresDailyReminderRepository(db),
    dailyRequests: new PostgresDailyRequests(db),
    blockedCreators: new PostgresBlockedCreators(db),
    worldPoints: new PostgresWorldPointsRepository(db),
    worldNicknames: new PostgresWorldNicknameRepository(db),
    likes: new PostgresDilemmaLikes(db),
    roomRepository: new PostgresRoomRepository(db, jobName),
    gameRepository: new PostgresGameRepository(db),
    sentGameRepository: new PostgresSentGameRepository(db),
    leagueRepository: new PostgresLeagueRepository(db),
    leagueDayRepository: new PostgresLeagueDayRepository(db),
    issues: new PostgresIssueRepository(db),
    moderationNotices: new PostgresModerationNoticeRepository(db),
    notifier: new PostgresPlayerNotifier(db),
    idGenerator: new RandomIdGenerator(),
    clock: new SystemClock(),
    published: PUBLISHED_VERSIONS,
  };
}
