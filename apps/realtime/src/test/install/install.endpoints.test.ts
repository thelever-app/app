import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, composedHttpServer } from '../support/room-server.ts';

describe('The routes of the offer to install TheLever', () => {
  it.each(['/install/offered', '/install/accepted'])(
    'should take %s at the end of a game',
    async (path) => {
      // Arrange
      const server = await composedHttpServer();

      // Act
      const counted = await request(server)
        .post(path)
        .set('Authorization', bearer('ana'))
        .send({ moment: 'game-end' });

      // Assert
      expect(counted.status).toBe(204);
    },
  );

  it('should refuse a moment where TheLever is not offered', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const counted = await request(server)
      .post('/install/offered')
      .set('Authorization', bearer('ana'))
      .send({ moment: 'daily-result' });

    // Assert
    expect(counted.status).toBe(400);
  });
});
