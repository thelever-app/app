import { LobbyChangedEvent } from '@thelever-app/game';
import { describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';
import { RoomConnection } from '../../../rooms/sockets/room-connection.ts';
import { SocketNotifier } from '../../../rooms/sockets/socket-notifier.ts';
import type { Recipient } from '../../../rooms/sockets/state-sender.ts';

/** A connection of a player in the room, whose socket records what is sent and how it closes. */
function connectionOf(playerId = 'TestAnaId') {
  const socket = { send: vi.fn(), close: vi.fn() };
  const connection = new RoomConnection(socket as unknown as WebSocket);
  connection.session = {
    roomId: 'TestRoomId',
    playerId,
    connectionId: `${playerId}Connection`,
    language: 'es',
  };
  return { connection, socket };
}

const connectionOfAna = () => connectionOf('TestAnaId');

/** A state sender that answers every connection the same. */
function stateSender(delivered: 'sent' | 'expelled') {
  return {
    send: vi.fn(async () => delivered),
    sendToEach: vi.fn(
      async (recipients: readonly Recipient[], whenExpelled: (recipient: Recipient) => void) => {
        if (delivered === 'expelled') recipients.forEach(whenExpelled);
      },
    ),
  };
}

describe('SocketNotifier', () => {
  describe('notify', () => {
    it('should send the state of every player of an event at once, so their room is read once', async () => {
      // Arrange
      const sender = stateSender('sent');
      const notifier = new SocketNotifier(sender);
      const ana = connectionOf('TestAnaId');
      const luis = connectionOf('TestLuisId');
      notifier.register('TestAnaId', ana.connection);
      notifier.register('TestLuisId', luis.connection);

      // Act
      await notifier.notify(
        ['TestAnaId', 'TestLuisId'],
        new LobbyChangedEvent('TestRoomId', 'settings-changed', 2),
      );

      // Assert
      expect(sender.sendToEach).toHaveBeenCalledExactlyOnceWith(
        [
          { connection: ana.connection, session: ana.connection.session },
          { connection: luis.connection, session: luis.connection.session },
        ],
        expect.any(Function),
      );
      expect(sender.send).not.toHaveBeenCalled();
    });

    it('should close the connection of whoever the state finds expelled', async () => {
      // Arrange
      const notifier = new SocketNotifier(stateSender('expelled'));
      const { connection, socket } = connectionOfAna();
      notifier.register('TestAnaId', connection);

      // Act
      await notifier.notify(
        ['TestAnaId'],
        new LobbyChangedEvent('TestRoomId', 'settings-changed', 2),
      );

      // Assert
      expect(socket.close).toHaveBeenCalledWith(1000, 'expelled');
    });
  });

  describe('sendState', () => {
    it('should close the connection of an expelled player and stop delivering to it', async () => {
      // Arrange
      const sender = stateSender('expelled');
      const notifier = new SocketNotifier(sender);
      const { connection, socket } = connectionOfAna();
      notifier.register('TestAnaId', connection);

      // Act
      await notifier.sendState(connection, connection.session!);
      await notifier.notify(
        ['TestAnaId'],
        new LobbyChangedEvent('TestRoomId', 'settings-changed', 2),
      );

      // Assert
      expect(socket.close).toHaveBeenCalledWith(1000, 'expelled');
      expect(sender.send).toHaveBeenCalledOnce();
      expect(sender.sendToEach).not.toHaveBeenCalled();
    });

    it('should leave a player who is still in the room connected', async () => {
      // Arrange
      const notifier = new SocketNotifier(stateSender('sent'));
      const { connection, socket } = connectionOfAna();
      notifier.register('TestAnaId', connection);

      // Act
      await notifier.sendState(connection, connection.session!);

      // Assert
      expect(socket.close).not.toHaveBeenCalled();
    });
  });
});
