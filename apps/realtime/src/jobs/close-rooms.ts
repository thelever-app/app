import {
  type Database,
  databaseConfigFrom,
  openDatabase,
  inTransaction,
  PostgresInstances,
} from '@thelever-app/db';
import {
  CloseSentGamesUseCase,
  DeleteClosedRoomsUseCase,
  DisconnectConnectionsUseCase,
} from '@thelever-app/game';
import { privacyUseCases } from '../composition/privacy.ts';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import { SILENT_AFTER_MS } from '../rooms/silent-instances.ts';
import { CloudLoggingLogger } from '../telemetry/cloud-logging-logger.ts';
import { startTelemetry } from '../telemetry/telemetry.ts';
import { privacyDependenciesIn } from './privacy-dependencies.ts';
import { sweepRooms } from './sweep-rooms.ts';

// The Cloud Run job close-rooms, which Cloud Scheduler runs every hour: no closed room lasts more
// than an hour and a quarter. It also records the sent games whose deadline ended as closed, which
// anyone opening them already sees, and deletes those closed a day before or more. It ends
// with an error if a room or a sent game could not be handled, so the next run tries again and the
// alert of the job fires.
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
const { roomRepository, gameRepository, sentGameRepository, notifier, clock } = dependencies;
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
    deleteClosedRooms: new DeleteClosedRoomsUseCase(roomRepository, gameRepository, clock),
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
} finally {
  await database.close();
  await telemetry?.shutdown();
}
