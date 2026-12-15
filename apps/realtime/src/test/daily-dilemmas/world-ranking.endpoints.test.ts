import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, composedHttpServer } from '../support/room-server.ts';

type Server = Awaited<ReturnType<typeof composedHttpServer>>;

/** Today for a device in UTC: today somewhere, as the server asks. */
const TODAY = new Date().toISOString().slice(0, 10);

const AVATAR = { face: 'face-03', hair: 'hair-29', color: 'turquoise' };

async function answersInALeague(server: Server, identity: string) {
  const founded = await request(server)
    .post('/leagues')
    .set('Authorization', bearer(identity))
    .send({
      nickname: 'Ana',
      avatar: AVATAR,
      name: 'Los del insti',
      dailyDilemmas: ['classic'],
      timeZone: 'UTC',
    });
  const leagueId = founded.body.leagueId as string;
  const { body: league } = await request(server)
    .get(`/leagues/${leagueId}?language=es`)
    .set('Authorization', bearer(identity));
  const today = league.today[0];
  await request(server)
    .post(`/leagues/${leagueId}/answers`)
    .set('Authorization', bearer(identity))
    .send({ ambience: 'classic', optionId: today.dilemma.optionIds[0], votePredictions: [] });
  return today as {
    day: string;
    reading: { options: { optionId: string }[] };
  };
}

async function offerOf(server: Server, identity: string, day: string) {
  return request(server)
    .get(`/daily-dilemmas/world-prediction?day=${day}&ambience=classic`)
    .set('Authorization', bearer(identity));
}

describe('The routes of the world ranking', () => {
  it('should give an empty world ranking to whoever has no world points yet', async () => {
    const server = await composedHttpServer();

    const ranking = await request(server)
      .get(`/world-ranking?day=${TODAY}&ambience=classic`)
      .set('Authorization', bearer('ana'));

    expect(ranking.status).toBe(200);
    expect(ranking.body).toMatchObject({
      players: 0,
      mine: null,
      today: null,
      nickname: null,
      first: [],
      lastWeek: null,
    });
  });

  it('should keep the world nickname and avatar the device chooses', async () => {
    const server = await composedHttpServer();

    const chosen = await request(server)
      .put('/world-ranking/nickname')
      .set('Authorization', bearer('ana'))
      .send({ nickname: 'Lucía', avatar: AVATAR });
    const ranking = await request(server)
      .get(`/world-ranking?day=${TODAY}&ambience=classic`)
      .set('Authorization', bearer('ana'));

    expect(chosen.status).toBe(204);
    expect(ranking.body.nickname).toMatchObject({ nickname: 'Lucía', avatar: AVATAR });
  });

  it('should refuse to report a world nickname nobody goes by', async () => {
    const server = await composedHttpServer();

    const reported = await request(server)
      .post('/world-ranking/reports')
      .set('Authorization', bearer('ana'))
      .send({ nicknameId: 'TestUnknownId', reason: 'offensive' });

    expect(reported.status).toBe(404);
    expect(reported.body.code).toBe('world-nickname-not-found');
  });

  it('should take the report of a world nickname', async () => {
    const server = await composedHttpServer();
    await request(server)
      .put('/world-ranking/nickname')
      .set('Authorization', bearer('luis'))
      .send({ nickname: 'Lucía', avatar: AVATAR });
    const { body } = await request(server)
      .get(`/world-ranking?day=${TODAY}&ambience=classic`)
      .set('Authorization', bearer('luis'));

    const reported = await request(server)
      .post('/world-ranking/reports')
      .set('Authorization', bearer('ana'))
      .send({ nicknameId: body.nickname.id, reason: 'impersonation', comment: 'TestComment' });

    expect(reported.status).toBe(204);
  });

  it('should offer whoever answered in a league to predict the world, once', async () => {
    const server = await composedHttpServer();
    const today = await answersInALeague(server, 'ana');

    const before = await offerOf(server, 'ana', today.day);
    const predicted = await request(server)
      .post('/daily-dilemmas/world-prediction')
      .set('Authorization', bearer('ana'))
      .send({
        day: today.day,
        ambience: 'classic',
        worldPrediction: today.reading.options.map(({ optionId }, at) => ({
          optionId,
          share: at === 0 ? 100 : 0,
        })),
      });
    const after = await offerOf(server, 'ana', today.day);
    const again = await request(server)
      .post('/daily-dilemmas/world-prediction')
      .set('Authorization', bearer('ana'))
      .send({
        day: today.day,
        ambience: 'classic',
        worldPrediction: today.reading.options.map(({ optionId }, at) => ({
          optionId,
          share: at === 0 ? 0 : 100,
        })),
      });

    expect(before.body).toEqual({ offered: true });
    expect(predicted.status).toBe(204);
    expect(after.body).toEqual({ offered: false });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('world-already-predicted');
  });
});
