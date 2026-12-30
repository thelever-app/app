import { AvatarVO } from '@thelever-app/avatar';
import {
  ConsoleLogger,
  type Database,
  inTransaction,
  PostgresDilemmaLikes,
  PostgresGameRepository,
  PostgresInstances,
  PostgresPlayerNotifier,
  PostgresRoomRepository,
} from '@thelever-app/db';
import { emptyTables, useTestDatabase } from '@thelever-app/db/test';
import { DeleteClosedRoomsUseCase, DisconnectConnectionsUseCase, Room } from '@thelever-app/game';
import {
  InMemoryGameRepository,
  InMemoryPlayedGames,
  InMemoryPlayerNotifier,
  InMemoryRoomRepository,
  InMemoryUsage,
  ManualClock,
  SequentialIdGenerator,
  SequentialRandomness,
} from '@thelever-app/game/in-memory';
import { beforeEach, describe, expect, it } from 'vitest';
import { sweepRooms } from '../../jobs/sweep-rooms.ts';
import { SILENT_AFTER_MS } from '../../rooms/silent-instances.ts';

const database = useTestDatabase<Database>();
const ids = new SequentialIdGenerator();

/** A room hosted by Ana, created at that moment, with that code. */
function roomOf(code: string, createdAt: Date): Room {
  return Room.create(
    {
      hostUnderEighteen: false,
      ambience: 'classic',
      hostNickname: 'Ana',
      hostIdentity: `TestAna${code}Identity`,
      hostAvatar: new AvatarVO('face-01', 'hair-01', 'mustard'),
      dilemmaLanguage: 'es',
      code,
      createdAt,
    },
    ids,
  );
}

/** The instance gave its last sign that many seconds ago. */
async function lastSeenAgo(id: string, seconds: number): Promise<void> {
  await database
    .db()
    .updateTable('instances')
    .set({ seen_at: new Date(Date.now() - seconds * 1000) })
    .where('id', '=', id)
    .execute();
}

/** Saves the room with its host connected through that instance since the room was created. */
async function connectedThrough(instanceId: string, room: Room, createdAt: Date): Promise<void> {
  room.connect(room.host.id, `${instanceId}Connection${room.code}`, createdAt);
  await new PostgresRoomRepository(database.db(), instanceId).save(room);
}

/** That many hours ago. */
function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60_000);
}

/** Closes no connection: as if the room behind a dead instance could not be read. */
class FailingDisconnectConnections extends DisconnectConnectionsUseCase {
  constructor() {
    super(
      new InMemoryRoomRepository(),
      new InMemoryGameRepository(),
      new InMemoryPlayerNotifier(),
      new ManualClock(new Date()),
      new InMemoryUsage(),
      new SequentialRandomness(),
    );
  }

  override async execute(): Promise<void> {
    throw new Error('The room cannot be read');
  }
}

async function sweep(
  disconnectConnections?: DisconnectConnectionsUseCase,
): Promise<readonly string[]> {
  const db = database.db();
  const rooms = new PostgresRoomRepository(db, 'TestJob');
  const games = new PostgresGameRepository(db);
  const clock = new ManualClock(new Date());
  const { deletedRoomIds } = await sweepRooms({
    instances: new PostgresInstances(db),
    disconnectConnections:
      disconnectConnections ??
      new DisconnectConnectionsUseCase(
        rooms,
        games,
        new PostgresPlayerNotifier(db),
        clock,
        new InMemoryUsage(),
        new SequentialRandomness(),
      ),
    runCommand: (command) => inTransaction(db, command),
    deleteClosedRooms: new DeleteClosedRoomsUseCase({
      roomRepository: rooms,
      gameRepository: games,
      likes: new PostgresDilemmaLikes(db),
      playedRooms: new InMemoryPlayedGames().ofRooms,
      clock,
      runCommand: (command) => inTransaction(db, command),
    }),
    silentAfterMs: SILENT_AFTER_MS,
    logger: new ConsoleLogger(),
  });
  return deletedRoomIds;
}

async function roomIds(): Promise<string[]> {
  const rows = await database.db().selectFrom('rooms').select('id').orderBy('id').execute();
  return rows.map(({ id }) => id);
}

describe('sweepRooms', () => {
  beforeEach(async () => {
    await emptyTables(database.db());
  });

  it('should delete a room whose only player was connected through an instance that died long ago', async () => {
    // Arrange
    const instances = new PostgresInstances(database.db());
    await instances.beat('TestDeadInstance');
    const room = roomOf('K7M2Q', hoursAgo(26));
    await connectedThrough('TestDeadInstance', room, hoursAgo(26));
    await lastSeenAgo('TestDeadInstance', 25 * 60 * 60);

    // Act
    const deleted = await sweep();

    // Assert
    expect(deleted).toEqual([room.id]);
    expect(await roomIds()).toEqual([]);
    expect(await database.db().selectFrom('instances').select('id').execute()).toEqual([]);
  });

  it('should count the day a closed room is kept from when a dead instance was last seen, not from the sweep', async () => {
    // Arrange
    const instances = new PostgresInstances(database.db());
    await instances.beat('TestDeadInstance');
    const room = roomOf('K7M2Q', hoursAgo(30));
    await connectedThrough('TestDeadInstance', room, hoursAgo(30));
    await lastSeenAgo('TestDeadInstance', 22 * 60 * 60);

    // Act
    const deleted = await sweep();

    // Assert
    expect(deleted).toEqual([]);
    expect(await roomIds()).toEqual([room.id]);
    const connections = await database.db().selectFrom('room_connections').select('id').execute();
    expect(connections).toEqual([]);
  });

  it('should delete the closed rooms even if it cannot close the connections of a dead instance, and then fail', async () => {
    // Arrange
    const instances = new PostgresInstances(database.db());
    await instances.beat('TestDeadInstance');
    await connectedThrough('TestDeadInstance', roomOf('K7M2Q', hoursAgo(26)), hoursAgo(26));
    await lastSeenAgo('TestDeadInstance', 25 * 60 * 60);
    const closed = roomOf('P3X8W', hoursAgo(26));
    await new PostgresRoomRepository(database.db(), 'TestDeadInstance').save(closed);

    // Act
    const swept = sweep(new FailingDisconnectConnections());

    // Assert
    await expect(swept).rejects.toThrow('The room cannot be read');
    expect(await roomIds()).not.toContain(closed.id);
  });

  it('should keep the rooms with a player connected through a live instance, and the new ones', async () => {
    // Arrange
    const instances = new PostgresInstances(database.db());
    await instances.beat('TestLiveInstance');
    const connected = roomOf('K7M2Q', hoursAgo(26));
    await connectedThrough('TestLiveInstance', connected, hoursAgo(26));
    const created = roomOf('P3X8W', new Date());
    await new PostgresRoomRepository(database.db(), 'TestLiveInstance').save(created);

    // Act
    const deleted = await sweep();

    // Assert
    expect(deleted).toEqual([]);
    expect(await roomIds()).toEqual([connected.id, created.id].sort());
  });
});
