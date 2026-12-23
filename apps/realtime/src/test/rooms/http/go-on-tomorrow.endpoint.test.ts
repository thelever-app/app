import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  bearer,
  composedHttpServer,
  JOIN_AVATAR,
  ROOM_CHOICES,
} from '../../support/room-server.ts';

/** Ana's room with Luis, whose game has not started. */
async function roomInTheLobby() {
  const server = await composedHttpServer();
  const { body: room } = await request(server)
    .post('/rooms')
    .set('Authorization', bearer('ana'))
    .send({ nickname: 'Ana', ...ROOM_CHOICES });
  await request(server)
    .post(`/rooms/${room.roomId}/players`)
    .set('Authorization', bearer('luis'))
    .send({ nickname: 'Luis', avatar: JOIN_AVATAR });
  const goOnTomorrow = (identity: string, body: object, roomId = room.roomId) =>
    request(server)
      .post(`/rooms/${roomId}/game-for-tomorrow`)
      .set('Authorization', bearer(identity))
      .send(body);
  return { goOnTomorrow };
}

const DEADLINE = { deadlineText: 'mañana a las 23:40' };

describe('POST /rooms/:roomId/game-for-tomorrow', () => {
  it('should send nothing before the game has ended', async () => {
    // Arrange
    const { goOnTomorrow } = await roomInTheLobby();

    // Act
    const response = await goOnTomorrow('luis', DEADLINE);

    // Assert
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'game-not-in-progress' });
  });

  it('should answer room-not-found without a room', async () => {
    // Arrange
    const { goOnTomorrow } = await roomInTheLobby();

    // Act
    const nowhere = await goOnTomorrow('ana', DEADLINE, 'no-room');

    // Assert
    expect(nowhere.status).toBe(404);
    expect(nowhere.body).toEqual({ code: 'room-not-found' });
  });

  it('should answer invalid-message to a deadline that hides characters', async () => {
    // Arrange
    const { goOnTomorrow } = await roomInTheLobby();

    // Act
    const response = await goOnTomorrow('luis', { deadlineText: 'mañana\u202e a las 23:40' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'invalid-message' });
  });
});
