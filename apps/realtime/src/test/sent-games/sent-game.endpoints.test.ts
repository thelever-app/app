import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { recordMetrics } from '../support/recorded-metrics.ts';
import { bearer, composedHttpServer, WEB_ORIGIN } from '../support/room-server.ts';

const recorded = recordMetrics();

const SEND = {
  nickname: 'Ana',
  avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
  members: ['Luis', 'Marta'],
  ambience: 'classic',
  deadlineHours: 24,
  deadlineText: 'mañana a las 16:00',
  dilemmaLanguage: 'es',
};

async function anaSends(
  server: Awaited<ReturnType<typeof composedHttpServer>>,
  body: object = SEND,
) {
  return request(server).post('/sent-games').set('Authorization', bearer('ana')).send(body);
}

describe('The routes of the sent games', () => {
  it('should send a game whose link has 128 random bits, closing in 24 hours', async () => {
    const server = await composedHttpServer();
    const before = Date.now();

    const response = await anaSends(server);

    expect(response.status).toBe(201);
    expect(response.body.sentGameId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    const deadline = new Date(response.body.deadlineAt).getTime();
    expect(deadline - before).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000 - 1000);
  });

  it('should send a game with the dilemma of a result, and refuse a result it does not know', async () => {
    const server = await composedHttpServer();

    const fromTheDaily = await anaSends(server, { ...SEND, fromDilemma: 'daily' });
    const fromNowhere = await anaSends(server, { ...SEND, fromDilemma: 'league' });

    expect(fromTheDaily.status).toBe(201);
    expect(fromNowhere.status).toBe(400);
  });

  it('should show the members to who opens the link, and their part once they claim one with their avatar', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;

    const opened = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const luis = opened.body.members.find(
      (member: { nickname: string }) => member.nickname === 'Luis',
    );
    const claim = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/claim`)
      .set('Authorization', bearer('luis'))
      .send({ avatar: { face: 'face-07', hair: 'hair-07', color: 'coral' } });
    const claimed = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));

    expect(opened.status).toBe(200);
    expect(opened.body.you).toBeNull();
    expect(opened.body.sender.nickname).toBe('Ana');
    expect(claim.status).toBe(204);
    expect(claimed.body.you.memberId).toBe(luis.memberId);
    expect(claimed.body.you.dilemmas).toHaveLength(claimed.body.dilemmaCount);
    expect(
      claimed.body.members.find((member: { nickname: string }) => member.nickname === 'Luis')
        .avatar,
    ).toEqual({ face: 'face-07', hair: 'hair-07', color: 'coral' });
  });

  it("should list the sent games of the device, the sender's too, with where it stands", async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;

    const ana = await request(server).get('/sent-games').set('Authorization', bearer('ana'));
    const luis = await request(server).get('/sent-games').set('Authorization', bearer('luis'));

    expect(ana.status).toBe(200);
    expect(ana.body.sentGames).toEqual([
      expect.objectContaining({
        sentGameId,
        sender: { nickname: 'Ana', avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' } },
        state: 'your-turn',
        waitingFor: ['Luis', 'Marta'],
      }),
    ]);
    expect(Date.parse(ana.body.serverTime)).not.toBeNaN();
    expect(luis.body.sentGames).toEqual([]);
    const listed = await recorded.pointsOf('thelever.sent_games.listed');
    expect(listed.map(({ attributes, value }) => ({ attributes, value }))).toEqual([
      { attributes: { state: 'your-turn' }, value: 1 },
    ]);
  });

  it('should let a device let go of its nickname, and a member sit out and play again', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;
    const opened = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const luis = opened.body.members.find(
      (member: { nickname: string }) => member.nickname === 'Luis',
    );
    await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/claim`)
      .set('Authorization', bearer('luis'))
      .send({});

    const letGo = await request(server)
      .post(`/sent-games/${sentGameId}/let-go`)
      .set('Authorization', bearer('luis'));
    const anaLetsGo = await request(server)
      .post(`/sent-games/${sentGameId}/let-go`)
      .set('Authorization', bearer('ana'));
    const sitOut = await request(server)
      .post(`/sent-games/${sentGameId}/sit-out`)
      .set('Authorization', bearer('ana'));
    const sittingOut = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('ana'));
    const playAgain = await request(server)
      .post(`/sent-games/${sentGameId}/play-again`)
      .set('Authorization', bearer('ana'));

    expect(letGo.status).toBe(204);
    expect(anaLetsGo.status).toBe(409);
    expect(anaLetsGo.body).toEqual({ code: 'nickname-in-play' });
    expect(sitOut.status).toBe(204);
    expect(sittingOut.body.you).toMatchObject({ sittingOut: true, canLetGoOfNickname: false });
    expect(playAgain.status).toBe(204);
  });

  it('should answer member-claimed to a second device that claims the same nickname', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;
    const opened = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const luis = opened.body.members[1].memberId;
    await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis}/claim`)
      .set('Authorization', bearer('luis'))
      .send({});

    const response = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis}/claim`)
      .set('Authorization', bearer('marta'))
      .send({});

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'member-claimed' });
  });

  it('should take a complete answer of a member and answer not-a-member to anyone else', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;
    const view = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('ana'));
    const [first] = view.body.you.dilemmas;
    const option = first.options[0].optionId;
    const answer = {
      vote: first.personInTheGap === view.body.you.memberId ? null : option,
      votePredictions: first.playersToPredict.map((playerId: string) => ({
        playerId,
        vote: option,
      })),
      language: 'es',
    };

    const answered = await request(server)
      .put(`/sent-games/${sentGameId}/answers/${first.dilemmaId}`)
      .set('Authorization', bearer('ana'))
      .send(answer);
    const notMember = await request(server)
      .put(`/sent-games/${sentGameId}/answers/${first.dilemmaId}`)
      .set('Authorization', bearer('marta'))
      .send(answer);

    expect(answered.status).toBe(204);
    expect(notMember.status).toBe(403);
    expect(notMember.body).toEqual({ code: 'not-a-member' });
  });

  it('should have each member predict 3 per dilemma when the sender sets it, and refuse it anonymous', async () => {
    const server = await composedHttpServer();
    const members = ['Luis', 'Marta', 'Pablo', 'Sara', 'Hugo', 'Lola'];
    const { sentGameId } = (
      await anaSends(server, { ...SEND, members, predictions: 'three-per-dilemma' })
    ).body;
    const anonymous = await anaSends(server, {
      ...SEND,
      members,
      ambience: 'spicy-no-filter',
      predictions: 'three-per-dilemma',
    });

    const view = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('ana'));

    expect(view.body.you.dilemmas[0].playersToPredict).toHaveLength(3);
    expect(anonymous.status).toBe(400);
  });

  it('should answer sent-game-not-found to a link that matches no sent game', async () => {
    const response = await request(await composedHttpServer())
      .get('/sent-games/TestMissingSentGame?language=es')
      .set('Authorization', bearer('luis'));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'sent-game-not-found' });
  });

  it('should answer duplicate-nickname when two members have the same nickname', async () => {
    const response = await anaSends(await composedHttpServer(), {
      ...SEND,
      members: ['Luis', 'luis'],
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'duplicate-nickname' });
  });

  it('should ask for the first access before opening a sent game', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;

    const response = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('someone-who-never-opened-the-app'));

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'first-access-required' });
  });
});

describe('GET /dilemmas-to-send', () => {
  it('should find the dilemmas of the catalog that suit the game the sender sets up', async () => {
    const response = await request(await composedHttpServer())
      .get('/dilemmas-to-send?language=es&adultsOnly=false&compromising=false')
      .set('Authorization', bearer('ana'));

    expect(response.status).toBe(200);
    expect(response.body.dilemmas.length).toBeGreaterThan(0);
    expect(
      response.body.dilemmas.every(({ minimumAge }: { minimumAge: number }) => minimumAge === 16),
    ).toBe(true);
  });
});

describe('GET /sent/:sentGameId', () => {
  const appPage = {
    html: async () =>
      '<!doctype html><html><head><title>TheLever</title></head><body></body></html>',
  };

  it('should answer with the page of the app and the preview of the link, without a token', async () => {
    const server = await composedHttpServer({ appPage });
    const { sentGameId } = (await anaSends(server, { ...SEND, nickname: 'Ana <3' })).body;

    const response = await request(server).get(`/sent/${sentGameId}`);

    expect(response.status).toBe(200);
    expect(response.type).toBe('text/html');
    expect(response.text).toContain(
      '<meta property="og:title" content="Partida de Ana &lt;3 · cierra mañana a las 16:00">',
    );
    // The dilemmas of the catalog in memory are fewer than 8.
    expect(response.text).toMatch(
      /<meta property="og:description" content="Clásico · \d+ dilemas\. Se vota por separado\.">/,
    );
    expect(response.text).toContain(
      `<meta property="og:image" content="${WEB_ORIGIN}/sent-game-preview.png">`,
    );
    expect(response.text).toContain('<body></body>');
  });

  it('should title the preview of the link with the name of the game, and say who sent it', async () => {
    const server = await composedHttpServer({ appPage });
    const { sentGameId } = (await anaSends(server, { ...SEND, name: 'Cena del viernes' })).body;

    const response = await request(server).get(`/sent/${sentGameId}`);

    expect(response.text).toContain(
      '<meta property="og:title" content="Cena del viernes · cierra mañana a las 16:00">',
    );
    expect(response.text).toMatch(
      /<meta property="og:description" content="Partida de Ana · Clásico · \d+ dilemas\. Se vota por separado\.">/,
    );
  });

  it('should let the sender stop waiting for a member, wait again and close the game, and nobody else', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;
    const opened = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const luis = opened.body.members.find(
      (member: { nickname: string }) => member.nickname === 'Luis',
    );
    await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/claim`)
      .set('Authorization', bearer('luis'))
      .send({});

    const unsaid = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/stop-waiting`)
      .set('Authorization', bearer('ana'));
    const luisCloses = await request(server)
      .post(`/sent-games/${sentGameId}/close`)
      .set('Authorization', bearer('luis'));
    const stopWaiting = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/stop-waiting`)
      .set('Authorization', bearer('ana'))
      .send({ closing: false });
    const stopped = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const again = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/stop-waiting`)
      .set('Authorization', bearer('ana'))
      .send({ closing: false });
    const waitAgain = await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/wait-again`)
      .set('Authorization', bearer('ana'));
    const waited = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));
    const close = await request(server)
      .post(`/sent-games/${sentGameId}/close`)
      .set('Authorization', bearer('ana'));
    const closed = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('ana'));

    expect(unsaid.status).toBe(400);
    expect(luisCloses.status).toBe(409);
    expect(luisCloses.body).toEqual({ code: 'not-the-sender' });
    expect(stopWaiting.status).toBe(204);
    expect(stopped.body.you).toMatchObject({ stoppedWaiting: true, sittingOut: true });
    expect(again.body).toEqual({ code: 'cannot-stop-waiting' });
    expect(waitAgain.status).toBe(204);
    expect(waited.body.you).toMatchObject({ stoppedWaiting: false, sittingOut: false });
    expect(close.status).toBe(204);
    expect(closed.body.closed).toBe(true);
  });

  it('should let only the sender delete the game, whose link then finds nothing', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;
    const opened = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('ana'));
    const luis = opened.body.members.find(
      (member: { nickname: string }) => member.nickname === 'Luis',
    );
    await request(server)
      .post(`/sent-games/${sentGameId}/members/${luis.memberId}/claim`)
      .set('Authorization', bearer('luis'))
      .send({});

    const luisDeletes = await request(server)
      .delete(`/sent-games/${sentGameId}`)
      .set('Authorization', bearer('luis'));
    const anaDeletes = await request(server)
      .delete(`/sent-games/${sentGameId}`)
      .set('Authorization', bearer('ana'));
    const gone = await request(server)
      .get(`/sent-games/${sentGameId}?language=es`)
      .set('Authorization', bearer('luis'));

    expect(opened.body.canDelete).toBe(true);
    expect(luisDeletes.body).toEqual({ code: 'not-the-sender' });
    expect(anaDeletes.status).toBe(204);
    expect(gone.body).toEqual({ code: 'sent-game-not-found' });
  });

  it("should write a nickname with `$'` as it is, never as a pattern of the replacement", async () => {
    const server = await composedHttpServer({ appPage });
    const { sentGameId } = (await anaSends(server, { ...SEND, nickname: "Ana$'" })).body;

    const response = await request(server).get(`/sent/${sentGameId}`);

    expect(response.text).toContain('content="Partida de Ana$&#39; · cierra mañana a las 16:00"');
    expect(response.text.match(/<body>/g)).toHaveLength(1);
  });

  it('should answer with the page of the app and a preview of the brand for a link to no game', async () => {
    const server = await composedHttpServer({ appPage });

    const response = await request(server).get('/sent/TestUnknownSentGame');

    expect(response.status).toBe(200);
    expect(response.text).toContain('<meta property="og:title" content="TheLever.app">');
  });
});

describe('GET /sent-games/:sentGameId/preview', () => {
  it('should say who sent the game to a device that has not finished the first access', async () => {
    const server = await composedHttpServer();
    const { sentGameId } = (await anaSends(server)).body;

    const response = await request(server)
      .get(`/sent-games/${sentGameId}/preview`)
      .set('Authorization', bearer('newcomer'));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ sender: { nickname: 'Ana', avatar: SEND.avatar } });
  });

  it('should say a link leads to no game', async () => {
    const server = await composedHttpServer();

    const response = await request(server)
      .get('/sent-games/TestUnknownSentGame/preview')
      .set('Authorization', bearer('newcomer'));

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('sent-game-not-found');
  });
});
