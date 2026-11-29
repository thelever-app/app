import {
  type Database,
  databaseConfigFrom,
  openDatabase,
  inTransaction,
  PostgresInstances,
} from '@thelever-app/db';
import { DeleteClosedRoomsUseCase, DisconnectConnectionsUseCase } from '@thelever-app/game';
import { privacyUseCases } from '../composition/privacy.ts';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import { SILENT_AFTER_MS } from '../rooms/silent-instances.ts';
import { CloudLoggingLogger } from '../telemetry/cloud-logging-logger.ts';
import { privacyDependenciesIn } from './privacy-dependencies.ts';
import { sweepRooms } from './sweep-rooms.ts';

// The Cloud Run job close-rooms, which Cloud Scheduler runs every hour: no closed room lasts more
// than an hour and a quarter. It ends with an error if a room could not be deleted, so the next
// run tries again and the alert of the job fires.
const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set');
const logger = new CloudLoggingLogger({ projectId });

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
const { roomRepository, gameRepository, notifier, clock } = dependencies;

try {
  await sweepRooms({
    instances: new PostgresInstances(db),
    disconnectConnections: new DisconnectConnectionsUseCase(
      roomRepository,
      gameRepository,
      notifier,
      clock,
      privacyUseCases(dependencies).usage,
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
} finally {
  await database.close();
}
