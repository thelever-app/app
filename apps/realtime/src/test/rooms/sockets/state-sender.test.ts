import type { Clock, GetGameStateUseCase, GetRoomStateUseCase } from '@thelever-app/game';
import { describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';
import { RoomConnection } from '../../../rooms/sockets/room-connection.ts';
import { StateSender } from '../../../rooms/sockets/state-sender.ts';

/** A connection of the player in the room, which records what it is sent. */
function connectionOf(playerId: string, roomId: string) {
  const connection = new RoomConnection({ send: vi.fn(), close: vi.fn() } as unknown as WebSocket);
  const session = {
    roomId,
    playerId,
    connectionId: `${playerId}Connection`,
    language: 'es' as const,
  };
  connection.session = session;
  const send = vi.spyOn(connection, 'send').mockImplementation(() => {});
  return { connection, session, send };
}

/** A room state use case that knows Ana in the lobby of her room and fails for the broken one. */
function roomStates() {
  return {
    executeForEach: vi.fn(async ({ roomId }: { roomId: string }) => {
      if (roomId === 'TestBrokenRoomId') throw new Error('the database is gone');
      return new Map(roomId === 'TestRoomId' ? [['TestAnaId', { currentGameId: null }]] : []);
    }),
  } as unknown as GetRoomStateUseCase;
}

function stateSender() {
  const clock: Clock = { now: () => new Date('2026-11-28T12:00:00Z') };
  return new StateSender(roomStates(), {} as GetGameStateUseCase, clock, () => {});
}

describe('StateSender', () => {
  describe('sendToEach', () => {
    it('should still send to the other rooms when one fails, and fail afterwards', async () => {
      // Arrange
      const sender = stateSender();
      const ana = connectionOf('TestAnaId', 'TestRoomId');
      const luis = connectionOf('TestLuisId', 'TestBrokenRoomId');

      // Act
      const sending = sender.sendToEach(
        [ana, luis].map(({ connection, session }) => ({ connection, session })),
        () => {},
      );

      // Assert
      await expect(sending).rejects.toThrow('the database is gone');
      expect(ana.send).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ type: 'room-state' }),
      );
      expect(luis.send).not.toHaveBeenCalled();
    });

    it('should tell whoever is no longer in the room, even when another room fails', async () => {
      // Arrange
      const sender = stateSender();
      const expelled = connectionOf('TestPabloId', 'TestRoomId');
      const luis = connectionOf('TestLuisId', 'TestBrokenRoomId');
      const whenExpelled = vi.fn();
      const expelledRecipient = { connection: expelled.connection, session: expelled.session };

      // Act
      const sending = sender.sendToEach(
        [expelledRecipient, { connection: luis.connection, session: luis.session }],
        whenExpelled,
      );

      // Assert
      await expect(sending).rejects.toThrow();
      expect(whenExpelled).toHaveBeenCalledExactlyOnceWith(expelledRecipient);
      expect(expelled.send).toHaveBeenCalledExactlyOnceWith({ type: 'expelled' });
      expect(expelled.connection.session).toBeUndefined();
    });
  });
});
