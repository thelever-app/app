import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, composedHttpServer } from '../support/room-server.ts';

const FEEDBACK = {
  rating: 4,
  improvements: ['dilemmas', 'other'],
  comment: 'Que se pueda jugar con más gente',
  moment: 'game-end',
  language: 'es',
  ambience: 'classic',
  webVersion: 'abc1234',
};

describe('The routes of the feedback', () => {
  it('should take the feedback of the player', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const given = await request(server)
      .post('/feedback')
      .set('Authorization', bearer('ana'))
      .send(FEEDBACK);

    // Assert
    expect(given.status).toBe(204);
  });

  it('should take feedback from Settings, without a comment nor an ambience', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const given = await request(server)
      .post('/feedback')
      .set('Authorization', bearer('ana'))
      .send({ ...FEEDBACK, comment: null, moment: 'settings', ambience: null });

    // Assert
    expect(given.status).toBe(204);
  });

  it('should take feedback without improvements, as the webs already installed send it', async () => {
    // Arrange
    const server = await composedHttpServer();
    const withoutImprovements = Object.fromEntries(
      Object.entries(FEEDBACK).filter(([field]) => field !== 'improvements'),
    );

    // Act
    const given = await request(server)
      .post('/feedback')
      .set('Authorization', bearer('ana'))
      .send(withoutImprovements);

    // Assert
    expect(given.status).toBe(204);
  });

  it('should measure the comment without the spaces around it, as the domain keeps it', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const given = await request(server)
      .post('/feedback')
      .set('Authorization', bearer('ana'))
      .send({ ...FEEDBACK, comment: `     ${'a'.repeat(495)}     ` });

    // Assert
    expect(given.status).toBe(204);
  });

  it.each([
    ['without a rating', { rating: null }],
    ['with a rating that is not one of the five faces', { rating: 6 }],
    ['with a comment of more than 500 characters', { comment: 'a'.repeat(501) }],
    ['with an improvement that is not one of the list', { improvements: ['everything'] }],
  ])('should refuse feedback %s', async (_case, wrong) => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const given = await request(server)
      .post('/feedback')
      .set('Authorization', bearer('ana'))
      .send({ ...FEEDBACK, ...wrong });

    // Assert
    expect(given.status).toBe(400);
    expect(given.body).toEqual({ code: 'invalid-message' });
  });

  it('should take that the player was asked for feedback at the result of the daily dilemma', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const offered = await request(server)
      .post('/feedback/offered')
      .set('Authorization', bearer('ana'))
      .send({ moment: 'daily-result' });

    // Assert
    expect(offered.status).toBe(204);
  });

  it('should refuse to count Settings as asking for feedback', async () => {
    // Arrange
    const server = await composedHttpServer();

    // Act
    const offered = await request(server)
      .post('/feedback/offered')
      .set('Authorization', bearer('ana'))
      .send({ moment: 'settings' });

    // Assert
    expect(offered.status).toBe(400);
  });
});
