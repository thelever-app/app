import {
  type Database,
  databaseConfigFrom,
  openDatabase,
  inTransaction,
  PostgresDailyRequests,
  PostgresDailySchedule,
  PostgresDailyVoteRepository,
  PostgresDilemmaRepository,
  PostgresInstances,
  PostgresLeagueDayRepository,
  PostgresLeagueRepository,
  PostgresWorldResultRepository,
} from '@thelever-app/db';
import {
  ForgetClosedWorldWeeksUseCase,
  ForgetEndedDailyVotesUseCase,
  ForgetPastDailyRequestsUseCase,
  PublishDailyWorldResultsUseCase,
  ScoreWorldPointsUseCase,
} from '@thelever-app/dilemmas';
import {
  CloseSentGamesUseCase,
  DeleteClosedRoomsUseCase,
  DisconnectConnectionsUseCase,
  SweepLeaguesUseCase,
} from '@thelever-app/game';
import { privacyUseCases } from '../composition/privacy.ts';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import { SILENT_AFTER_MS } from '../rooms/silent-instances.ts';
import { CloudLoggingLogger } from '../telemetry/cloud-logging-logger.ts';
import { startTelemetry } from '../telemetry/telemetry.ts';
import { privacyDependenciesIn } from './privacy-dependencies.ts';
import { noticeKeysFrom, sendDailyReminders } from './send-daily-reminders.ts';
import { sweepRooms } from './sweep-rooms.ts';

// The Cloud Run job close-rooms, which Cloud Scheduler runs every hour: no closed room lasts more
// than an hour and a quarter. It also records the sent games whose deadline ended as closed, which
// anyone opening them already sees, and deletes those closed a day before or more. It closes the
// days of the leagues that are due and forgets what they no longer keep, publishes the world result
// of the daily dilemmas being played, gives the world points of the days that ended everywhere and
// forgets the weeks of the world ranking closed 8 weeks ago, sends the notices of the daily
// reminder due this hour, at 19:00 on the clock of each device, and forgets the votes of the day
// kept until now and what the players asked the automatic filter for before today. It ends with
// an error if anything could not be handled, so the next run tries again and the alert of the job
// fires; a notice already sent is never sent again.
const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set');
const logger = new CloudLoggingLogger({ projectId });
// The sent games closed by their deadline count in the metric of the sent games, which the job
// sends before it ends. Only in Cloud Run, which sets CLOUD_RUN_JOB; it keeps no traces.
const telemetry = process.env.CLOUD_RUN_JOB
  ? startTelemetry({ projectId, sampleRatio: 0, logger })
  : undefined;

// DATABASE_URL locally; CLOUD_SQL_INSTANCE and DB_USER in Cloud Run, as for the room server.
// One connection is enough: it does one thing after the other, and inside a command the notifier
// goes through its transaction. It counts in the budget of connections of deploy-environment.yml.
const database = await openDatabase<Database>(databaseConfigFrom(process.env), {
  maxConnections: 1,
  logger,
});
const db = database.db;
// The job serves no connection: the repository never saves one under this name. A game that ends
// when it closes the connections of a dead instance is recorded in the analytics, as in the rooms.
const dependencies = privacyDependenciesIn(db, 'close-rooms');
const { roomRepository, gameRepository, sentGameRepository, history, notifier, clock } =
  dependencies;
const usage = privacyUseCases(dependencies).usage;

try {
  await sweepRooms({
    instances: new PostgresInstances(db),
    disconnectConnections: new DisconnectConnectionsUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      usage,
      new CryptoRandomness(),
    ),
    runCommand: (command) => inTransaction(db, command),
    deleteClosedRooms: new DeleteClosedRoomsUseCase(roomRepository, gameRepository, clock, history),
    silentAfterMs: SILENT_AFTER_MS,
    logger,
  });
} catch (error) {
  logger.error('closing the rooms failed', error);
  process.exitCode = 1;
}
try {
  const { closedIds, deletedIds } = await new CloseSentGamesUseCase(
    sentGameRepository,
    clock,
    usage,
    (command) => inTransaction(db, command),
  ).execute();
  logger.info('sent games closed and deleted', {
    closed: closedIds.length,
    deleted: deletedIds.length,
  });
} catch (error) {
  logger.error('closing the sent games failed', error);
  process.exitCode = 1;
}
try {
  const { deletedLeagueIds } = await new SweepLeaguesUseCase(
    new PostgresLeagueRepository(db),
    new PostgresLeagueDayRepository(db),
    clock,
    (command) => inTransaction(db, command),
  ).execute();
  logger.info('leagues swept', { deleted: deletedLeagueIds.length });
} catch (error) {
  logger.error('sweeping the leagues failed', error);
  process.exitCode = 1;
}
try {
  await new PublishDailyWorldResultsUseCase(
    new PostgresDailySchedule(db),
    new PostgresDilemmaRepository(db),
    new PostgresWorldResultRepository(db),
    clock,
  ).execute();
  logger.info('the world results of the daily dilemmas were published', {});
} catch (error) {
  logger.error('publishing the world results of the daily dilemmas failed', error);
  process.exitCode = 1;
}
// After publishing, so the points of a day that just ended go against its last world result, and
// before forgetting the votes of the day, which they come from.
try {
  await new ScoreWorldPointsUseCase(
    dependencies.dailyVotes,
    new PostgresDilemmaRepository(db),
    dependencies.worldResults,
    dependencies.worldPoints,
    clock,
  ).execute();
  await new ForgetClosedWorldWeeksUseCase(dependencies.worldPoints, clock).execute();
  logger.info('the world points of the days that ended were given', {});
} catch (error) {
  logger.error('giving the world points failed', error);
  process.exitCode = 1;
}
// The keys of the notices, only where the deploy gives them; locally the reminder sends nothing.
const noticeKeys = noticeKeysFrom(process.env);
try {
  if (noticeKeys) {
    const { sent, turnedOff, failed } = await sendDailyReminders(db, noticeKeys, clock);
    logger.info('notices of the daily reminder sent', { sent, turnedOff, failed });
  }
} catch (error) {
  logger.error('sending the notices of the daily reminder failed', error);
  process.exitCode = 1;
}
try {
  const { forgotten } = await new ForgetEndedDailyVotesUseCase(
    new PostgresDailyVoteRepository(db),
    clock,
  ).execute();
  logger.info('votes of the day forgotten', { forgotten });
} catch (error) {
  logger.error('forgetting the votes of the day failed', error);
  process.exitCode = 1;
}
try {
  const { forgotten } = await new ForgetPastDailyRequestsUseCase(
    new PostgresDailyRequests(db),
    clock,
  ).execute();
  logger.info('requests of the days before forgotten', { forgotten });
} catch (error) {
  logger.error('forgetting the requests of the days before failed', error);
  process.exitCode = 1;
} finally {
  await database.close();
  await telemetry?.shutdown();
}
