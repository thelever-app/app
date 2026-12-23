import { Dilemma, ExploreCatalogUseCase, type PlayedDilemmas } from '@thelever-app/dilemmas';
import {
  InMemoryCatalogQueries,
  InMemoryDilemmaRepository,
} from '@thelever-app/dilemmas/in-memory';
import type { SealProvider } from '@thelever-app/game';
import { MAXIMUM_PLAYED_DILEMMAS } from '@thelever-app/protocol';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.ts';
import { ExploreCatalogEndpoint, SearchCatalogEndpoint } from '../../catalog/catalog.endpoints.ts';
import { onLoopback } from '../support/loopback.ts';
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

describe('POST /catalog/search', () => {
  type Listed = { dilemmaId: string; category: string; minimumAge: number };

  async function search(filters: object, player = 'ana') {
    const response = await request(await composedHttpServer())
      .post('/catalog/search')
      .set('Authorization', bearer(player))
      .send({ language: 'es', order: 'best', ...filters });
    return { response, page: response.body as { dilemmas: Listed[]; total: number } };
  }

  it('should list the same dilemmas in both orders', async () => {
    // Act
    const best = await search({ order: 'best' });
    const newest = await search({ order: 'newest' });

    // Assert
    expect(best.response.status).toBe(200);
    const idsOf = ({ page }: typeof best) => page.dilemmas.map(({ dilemmaId }) => dilemmaId).sort();
    expect(best.page.total).toBeGreaterThan(1);
    expect(newest.page.total).toBe(best.page.total);
    expect(idsOf(newest)).toEqual(idsOf(best));
  });

  it('should only list the dilemmas of the filters, without those played', async () => {
    // Arrange
    const filters = {
      categories: ['honesty', 'life-and-death'],
      content: { age: 'from-16', compromising: 'no' },
    };

    // Act
    const all = await search(filters);
    const unplayed = await search({ ...filters, playedDilemmaIds: ['seed-trolley'] });

    // Assert
    expect(all.page.dilemmas.map(({ dilemmaId }) => dilemmaId)).toContain('seed-trolley');
    for (const { category, minimumAge } of all.page.dilemmas) {
      expect(filters.categories).toContain(category);
      expect(minimumAge).toBe(16);
    }
    expect(unplayed.page.dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toContain('seed-trolley');
    expect(unplayed.page.total).toBe(all.page.total - 1);
  });

  it('should take as many dilemmas played as a device keeps', async () => {
    // Act
    const { response } = await search({
      playedDilemmaIds: Array.from(
        { length: MAXIMUM_PLAYED_DILEMMAS },
        (_, at) => `TestPlayed-${String(at).padStart(25, '0')}`,
      ),
    });

    // Assert
    expect(response.status).toBe(200);
  });

  it('should answer invalid-message to a filter it does not know', async () => {
    // Act
    const { response } = await search({ tone: 'spicy' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'invalid-message' });
  });

  it('should reject a request without a token', async () => {
    // Act
    const response = await request(await composedHttpServer())
      .post('/catalog/search')
      .send({ language: 'es', order: 'best' });

    // Assert
    expect(response.status).toBe(401);
  });
});

describe('The catalog of someone under 18', () => {
  /** A dilemma of the general catalog for that age. */
  function dilemmaFor(minimumAge: 16 | 18): Dilemma {
    const id = `TestFor${minimumAge}`;
    return Dilemma.restore({
      id,
      publicId: `${id}PublicId`,
      language: 'es',
      creator: { type: 'curation-team' },
      visibility: 'public',
      version: {
        number: 1,
        text: `TextOf${id}`,
        options: [
          { id: `${id}Option1`, text: 'TestOption1' },
          { id: `${id}Option2`, text: 'TestOption2' },
        ],
        category: 'honesty',
        tags: ['testtag'],
        minimumAge,
        type: 'standard',
        compromising: false,
        scale: 'everyday',
        fixedOrder: false,
        status: 'in-catalog',
      },
    });
  }

  /** Both ways to ask for the catalog, with a dilemma for each age, for someone of that seal. */
  async function catalogFor(underEighteen: boolean) {
    const dilemmas = new InMemoryDilemmaRepository();
    await dilemmas.save(dilemmaFor(16));
    await dilemmas.save(dilemmaFor(18));
    const played: PlayedDilemmas = {
      countsOf: async () => ({ games: 0, answers: 0, reactions: [], currentAnswers: [] }),
      likesAndAnswersOf: async () => [],
      likesOf: async () => [],
    };
    const explore = new ExploreCatalogUseCase(
      new InMemoryCatalogQueries(dilemmas, played),
      dilemmas,
      played,
    );
    const seals = { sealFor: async () => ({ underEighteen }) } as unknown as SealProvider;
    const server = await onLoopback(
      createApp(
        [new ExploreCatalogEndpoint(explore, seals), new SearchCatalogEndpoint(explore, seals)],
        {
          authenticate: (_req, res, next) => {
            res.locals.identity = 'ana';
            next();
          },
          errorHandler: (error: Error, _req, _res, next) => next(error),
          webOrigins: [],
        },
      ),
    );
    const idsOf = (body: { dilemmas: { dilemmaId: string }[] }) =>
      body.dilemmas.map(({ dilemmaId }) => dilemmaId).sort();
    return {
      opened: async () =>
        idsOf((await request(server).get('/catalog').query({ language: 'es' })).body),
      searched: async (content?: object) =>
        idsOf(
          (
            await request(server)
              .post('/catalog/search')
              .send({ language: 'es', order: 'best', ...(content && { content }) })
          ).body,
        ),
    };
  }

  it('should never bring a dilemma for adults, not even when asked for them', async () => {
    // Arrange
    const { opened, searched } = await catalogFor(true);

    // Assert
    expect(await opened()).toEqual(['TestFor16']);
    expect(await searched()).toEqual(['TestFor16']);
    expect(await searched({ age: 'adults-only', compromising: 'any' })).toEqual([]);
  });

  it('should bring them to someone of 18 or over', async () => {
    // Arrange
    const { opened, searched } = await catalogFor(false);

    // Assert
    expect(await opened()).toEqual(['TestFor16', 'TestFor18']);
    expect(await searched({ age: 'adults-only', compromising: 'any' })).toEqual(['TestFor18']);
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
