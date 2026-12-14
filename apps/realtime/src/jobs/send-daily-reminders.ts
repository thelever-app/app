import {
  type DatabaseClient,
  PostgresDailyReminderRepository,
  PostgresDailySchedule,
  PostgresDailyVoteRepository,
  PostgresDilemmaRepository,
  PostgresLeagueDayRepository,
  PostgresLeagueRepository,
  PostgresWorldResultRepository,
} from '@thelever-app/db';
import {
  CastDailyVoteUseCase,
  type Clock,
  FindDailyVoteUseCase,
  FindScheduledDailyDilemmaUseCase,
  ReadDailyDilemmaUseCase,
  SendDailyRemindersUseCase,
  type SendDailyRemindersOutput,
} from '@thelever-app/dilemmas';
import { ListYourLeaguesUseCase } from '@thelever-app/game';
import { LeaguesWaitingInGame } from '@thelever-app/integrations/dilemmas';
import { DilemmasDailyDilemmas } from '@thelever-app/integrations/game';
import { type NoticeKeys, WebPushNotifier } from '../notices/web-push-notifier.ts';

/** Who the push services may write to about the notices: the address of contact of the app. */
export const NOTICES_SUBJECT = 'mailto:privacidad@thelever.app';

/**
 * The keys of the notices from the environment: the public one in VAPID_PUBLIC_KEY and the private
 * one, from Secret Manager, in VAPID_PRIVATE_KEY. None where either is missing, as locally.
 */
export function noticeKeysFrom(env: NodeJS.ProcessEnv): NoticeKeys | undefined {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env;
  return publicKey && privateKey ? { publicKey, privateKey, subject: NOTICES_SUBJECT } : undefined;
}

/**
 * Sends the notices of the daily reminder due this hour, with the stores in PostgreSQL. Which
 * league waits for each player comes from its leagues, as its home lists them.
 */
export async function sendDailyReminders(
  db: DatabaseClient,
  keys: NoticeKeys,
  clock: Clock,
): Promise<SendDailyRemindersOutput> {
  const dilemmaRepository = new PostgresDilemmaRepository(db);
  const dailySchedule = new PostgresDailySchedule(db);
  const dailyVotes = new PostgresDailyVoteRepository(db);
  const reminders = new PostgresDailyReminderRepository(db);
  const dailyDilemmas = new DilemmasDailyDilemmas({
    findScheduled: new FindScheduledDailyDilemmaUseCase(dilemmaRepository, dailySchedule),
    findVote: new FindDailyVoteUseCase(dailyVotes),
    read: new ReadDailyDilemmaUseCase(dilemmaRepository),
    cast: new CastDailyVoteUseCase(
      dilemmaRepository,
      dailySchedule,
      dailyVotes,
      new PostgresWorldResultRepository(db),
      clock,
      reminders,
    ),
  });
  const leagues = new LeaguesWaitingInGame(
    new ListYourLeaguesUseCase(
      new PostgresLeagueRepository(db),
      new PostgresLeagueDayRepository(db),
      dailyDilemmas,
      clock,
    ),
  );
  return new SendDailyRemindersUseCase(
    reminders,
    dailyVotes,
    dailySchedule,
    dilemmaRepository,
    leagues,
    new WebPushNotifier(keys),
    clock,
  ).execute();
}
