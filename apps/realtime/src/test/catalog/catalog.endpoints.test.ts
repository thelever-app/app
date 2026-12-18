import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, composedHttpServer } from '../support/room-server.ts';

describe('GET /catalog', () => {
  it('should list the public dilemmas in a language, each with what its row shows', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog')
      .query({ language: 'es' })
      .set('Authorization', bearer('ana'));

    // Assert
    expect(response.status).toBe(200);
    expect(response.body.dilemmas).toContainEqual({
      dilemmaId: 'seed-trolley',
      originalId: 'seed-trolley',
      publicId: 'seed-trolley-public',
      text: expect.any(String),
      category: 'life-and-death',
      tags: ['tranvía', 'sacrificio'],
      minimumAge: 16,
      compromising: false,
      hasGap: false,
      optionCount: 2,
      own: false,
      liked: null,
    });
  });

  it('should only list the dilemmas of the categories asked', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog')
      .query({ language: 'es', categories: 'honesty' })
      .set('Authorization', bearer('ana'));

    // Assert
    const categories = (response.body as { dilemmas: { category: string }[] }).dilemmas.map(
      ({ category }) => category,
    );
    expect(categories.length).toBeGreaterThan(0);
    expect(new Set(categories)).toEqual(new Set(['honesty']));
  });

  it('should answer invalid-message without the language of the dilemmas', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog')
      .set('Authorization', bearer('ana'));

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'invalid-message' });
  });

  it('should reject a request without a token', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog')
      .query({ language: 'es' });

    // Assert
    expect(response.status).toBe(401);
  });
});

describe('GET /catalog/:publicId', () => {
  it('should show how a dilemma is doing, but never how people voted it', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog/seed-trolley-public')
      .set('Authorization', bearer('ana'));

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      dilemmaId: 'seed-trolley',
      publicId: 'seed-trolley-public',
      language: 'es',
      status: 'in-catalog',
      own: false,
      liked: null,
      statistics: { games: 0, answers: 0, likes: 0, topReactions: [] },
    });
    expect(response.body.statistics).not.toHaveProperty('voteSplit');
  });

  it('should answer dilemma-not-found for a dilemma the catalog does not show', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .get('/catalog/TestUnknownPublicId')
      .set('Authorization', bearer('ana'));

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'dilemma-not-found' });
  });
});

describe('PUT /catalog/:dilemmaId/like', () => {
  it('should keep the like of the player, and take it back', async () => {
    // Arrange
    const server = await composedHttpServer();
    const detail = async () =>
      (
        await request(server)
          .get('/catalog/seed-trolley-public')
          .set('Authorization', bearer('ana'))
      ).body as { liked: string | null; statistics: { likes: number } };

    // Act
    const liked = await request(server)
      .put('/catalog/seed-trolley/like')
      .set('Authorization', bearer('ana'))
      .send({ liked: true });
    const afterLiking = await detail();
    await request(server)
      .put('/catalog/seed-trolley/like')
      .set('Authorization', bearer('ana'))
      .send({ liked: false });

    // Assert
    expect(liked.status).toBe(204);
    expect(afterLiking).toMatchObject({ liked: 'catalog', statistics: { likes: 1 } });
    expect(await detail()).toMatchObject({ liked: null, statistics: { likes: 0 } });
  });

  it('should answer dilemma-not-likeable for a dilemma the catalog does not show', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .put('/catalog/TestUnknownDilemma/like')
      .set('Authorization', bearer('ana'))
      .send({ liked: true });

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'dilemma-not-likeable' });
  });
});

describe('Voting alone from the catalog', () => {
  it('should preview a dilemma of the catalog and count the vote alone for it', async () => {
    // Arrange
    const server = await composedHttpServer();
    const preview = await request(server)
      .get('/dilemmas/seed-trolley-public')
      .query({ for: 'catalog' })
      .set('Authorization', bearer('ana'));
    const [option] = (preview.body as { options: { optionId: string }[] }).options;

    // Act
    const vote = await request(server)
      .post('/dilemmas/seed-trolley-public/vote')
      .query({ for: 'catalog' })
      .set('Authorization', bearer('ana'))
      .send({ optionId: option?.optionId });

    // Assert
    expect(preview.status).toBe(200);
    expect(vote.status).toBe(204);
    const detail = await request(server)
      .get('/catalog/seed-trolley-public')
      .set('Authorization', bearer('ana'));
    expect(detail.body).toMatchObject({ statistics: { answers: 1 } });
  });

  it('should answer how the world voted a dilemma voted alone from the catalog', async () => {
    // Arrange
    const server = await composedHttpServer();
    const preview = await request(server)
      .get('/dilemmas/seed-trolley-public')
      .query({ for: 'catalog' })
      .set('Authorization', bearer('ana'));
    const options = (preview.body as { options: { optionId: string }[] }).options;

    // Act
    const response = await request(server)
      .get('/dilemmas/seed-trolley-public/world-result')
      .query({
        for: 'catalog',
        option: options[0]?.optionId,
        prediction: options
          .map(({ optionId }, at) => `${optionId}:${at === 0 ? 100 : 0}`)
          .join(','),
      })
      .set('Authorization', bearer('ana'));

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ shown: false });
  });
});

describe('POST /catalog/:dilemmaId/reports', () => {
  it('should hand Moderation the report of a public dilemma', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .post('/catalog/seed-trolley/reports')
      .set('Authorization', bearer('ana'))
      .send({ reason: 'confusing', language: 'es' });

    // Assert
    expect(response.status).toBe(204);
  });

  it('should answer dilemma-not-found for a dilemma the catalog does not show', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .post('/catalog/TestUnknownDilemma/reports')
      .set('Authorization', bearer('ana'))
      .send({ reason: 'confusing', language: 'es' });

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'dilemma-not-found' });
  });
});
