import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { recordMetrics } from '../support/recorded-metrics.ts';
import { bearer, composedHttpServer } from '../support/room-server.ts';

const recorded = recordMetrics();

type Server = Awaited<ReturnType<typeof composedHttpServer>>;

const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'mustard' };
/** Today for a device in UTC: today somewhere, as the server asks. */
const TODAY = new Date().toISOString().slice(0, 10);

async function anaFounds(server: Server): Promise<string> {
  const founded = await request(server)
    .post('/leagues')
    .set('Authorization', bearer('ana'))
    .send({
      nickname: 'Ana',
      avatar: AVATAR,
      name: 'Los del insti',
      dailyDilemmas: ['classic'],
      timeZone: 'UTC',
    });
  expect(founded.status).toBe(201);
  return founded.body.leagueId as string;
}

async function joins(server: Server, leagueId: string, identity: string, nickname: string) {
  return request(server)
    .post(`/leagues/${leagueId}/members`)
    .set('Authorization', bearer(identity))
    .send({ nickname, avatar: AVATAR });
}

async function leagueOf(server: Server, leagueId: string, identity: string) {
  return request(server)
    .get(`/leagues/${leagueId}?language=es`)
    .set('Authorization', bearer(identity));
}

describe('The routes of the daily dilemma', () => {
  it('should show the dilemmas of the day and take a vote alone, once, counted by its ambience', async () => {
    const server = await composedHttpServer();

    const before = await request(server)
      .get(`/daily-dilemmas?day=${TODAY}&language=es`)
      .set('Authorization', bearer('ana'));
    const classic = before.body.dilemmas.find(
      ({ ambience }: { ambience: string }) => ambience === 'classic',
    );
    const vote = {
      day: TODAY,
      ambience: 'classic',
      language: 'es',
      optionId: classic.options[0].optionId,
      worldPrediction: classic.options.map(({ optionId }: { optionId: string }, at: number) => ({
        optionId,
        share: at === 0 ? 40 : at === 1 ? 60 : 0,
      })),
    };
    const voted = await request(server)
      .post('/daily-dilemmas/votes')
      .set('Authorization', bearer('ana'))
      .send(vote);
    const again = await request(server)
      .post('/daily-dilemmas/votes')
      .set('Authorization', bearer('ana'))
      .send(vote);

    expect(before.status).toBe(200);
    expect(classic.yours).toBeNull();
    expect(voted.status).toBe(201);
    expect(
      voted.body.dilemmas.find(({ ambience }: { ambience: string }) => ambience === 'classic')
        .yours,
    ).toMatchObject({
      optionId: vote.optionId,
      worldPrediction: vote.worldPrediction,
      world: { shown: false },
    });
    expect(again.status).toBe(409);
    const counted = await recorded.pointsOf('thelever.daily_votes');
    expect(counted.map(({ attributes, value }) => ({ attributes, value }))).toEqual([
      { attributes: { ambience: 'classic' }, value: 1 },
    ]);
  });

  it('should refuse a day that is not today anywhere', async () => {
    const server = await composedHttpServer();

    const response = await request(server)
      .get('/daily-dilemmas?day=2001-01-01&language=es')
      .set('Authorization', bearer('ana'));

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('not-today');
  });
});

describe('The route of the classic daily dilemma, for the widget of other websites', () => {
  it('should show the classic dilemma of the day without a token, and nothing of any vote or of the world', async () => {
    const server = await composedHttpServer();
    const { body: daily } = await request(server)
      .get(`/daily-dilemmas?day=${TODAY}&language=es`)
      .set('Authorization', bearer('ana'));
    const classic = daily.dilemmas.find(
      ({ ambience }: { ambience: string }) => ambience === 'classic',
    );

    const response = await request(server)
      .get(`/daily-dilemmas/classic?day=${TODAY}&language=es`)
      .set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      dilemma: { language: 'es', text: classic.text, options: classic.options },
    });
    expect(response.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
  });

  it('should refuse a day that is not today anywhere', async () => {
    const server = await composedHttpServer();

    const response = await request(server).get(
      '/daily-dilemmas/classic?day=2001-01-01&language=es',
    );

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('not-today');
  });
});

describe('The routes of the leagues', () => {
  it('should found a league whose link has 128 random bits, and let others join it from its link', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);

    const preview = await request(server)
      .get(`/leagues/${leagueId}/preview`)
      .set('Authorization', bearer('luis'));
    const joined = await joins(server, leagueId, 'luis', 'Luis');
    const taken = await joins(server, leagueId, 'marta', 'luis');
    const yours = await request(server).get('/leagues').set('Authorization', bearer('luis'));

    expect(leagueId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(preview.body).toMatchObject({
      name: 'Los del insti',
      founder: 'Ana',
      members: [{ nickname: 'Ana' }],
      member: false,
    });
    expect(joined.status).toBe(204);
    expect(taken.status).toBe(400);
    expect(taken.body.code).toBe('nickname-in-the-league');
    expect(yours.body.leagues).toEqual([
      expect.objectContaining({
        leagueId,
        name: 'Los del insti',
        dailyDilemmas: ['classic'],
        today: [{ ambience: 'classic', answered: false, missing: 2, toPredict: [] }],
        week: { position: 1, points: 0, closed: false },
      }),
    ]);
  });

  it('should take the answer of the day of a member, who sees who answered and never what', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);
    await joins(server, leagueId, 'luis', 'Luis');
    const { body: league } = await leagueOf(server, leagueId, 'luis');
    const ana = league.members.find(({ nickname }: { nickname: string }) => nickname === 'Ana');
    const [first] = league.today[0].dilemma.optionIds;
    const answer = {
      ambience: 'classic',
      optionId: first,
      votePredictions: [{ playerId: ana.memberId, vote: first }],
    };

    const answered = await request(server)
      .post(`/leagues/${leagueId}/answers`)
      .set('Authorization', bearer('luis'))
      .send(answer);
    const again = await request(server)
      .post(`/leagues/${leagueId}/answers`)
      .set('Authorization', bearer('luis'))
      .send(answer);
    const seenByAna = await leagueOf(server, leagueId, 'ana');
    const reminded = await request(server)
      .post(`/leagues/${leagueId}/reminders`)
      .set('Authorization', bearer('luis'));

    expect(answered.status).toBe(200);
    expect(answered.body).toEqual({ offerReminder: false });
    expect(again.body.code).toBe('already-answered-the-day');
    expect(seenByAna.body.today[0].answered).toEqual([league.youId]);
    expect(seenByAna.body.today[0].yourAnswer).toBeNull();
    expect(seenByAna.body.today[0].reveal).toBeNull();
    expect(JSON.stringify(seenByAna.body)).not.toContain('votePredictions":[{');
    expect(reminded.status).toBe(204);
  });

  it('should let a member who answered predict who joined after, and see their vote then', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);
    await joins(server, leagueId, 'luis', 'Luis');
    const { body: league } = await leagueOf(server, leagueId, 'luis');
    const memberOf = (body: typeof league, nickname: string) =>
      body.members.find((member: { nickname: string }) => member.nickname === nickname).memberId;
    const { day, dilemma } = league.today[0];
    const [first] = dilemma.optionIds;
    await request(server)
      .post(`/leagues/${leagueId}/answers`)
      .set('Authorization', bearer('luis'))
      .send({
        ambience: 'classic',
        optionId: first,
        votePredictions: [{ playerId: memberOf(league, 'Ana'), vote: first }],
      });
    await joins(server, leagueId, 'marta', 'Marta');
    const withMarta = (await leagueOf(server, leagueId, 'luis')).body;
    const marta = memberOf(withMarta, 'Marta');
    await request(server)
      .post(`/leagues/${leagueId}/answers`)
      .set('Authorization', bearer('marta'))
      .send({
        ambience: 'classic',
        optionId: first,
        votePredictions: [
          { playerId: memberOf(withMarta, 'Ana'), vote: first },
          { playerId: memberOf(withMarta, 'Luis'), vote: first },
        ],
      });
    const before = (await leagueOf(server, leagueId, 'luis')).body;
    const prediction = {
      day,
      ambience: 'classic',
      votePredictions: [{ playerId: marta, vote: first }],
    };

    const predicted = await request(server)
      .post(`/leagues/${leagueId}/predictions`)
      .set('Authorization', bearer('luis'))
      .send(prediction);
    const byAna = await request(server)
      .post(`/leagues/${leagueId}/predictions`)
      .set('Authorization', bearer('ana'))
      .send(prediction);
    const after = (await leagueOf(server, leagueId, 'luis')).body;
    const liked = await request(server)
      .put(`/leagues/${leagueId}/likes`)
      .set('Authorization', bearer('luis'))
      .send({ day, ambience: 'classic', liked: true });
    const likedByAna = await request(server)
      .put(`/leagues/${leagueId}/likes`)
      .set('Authorization', bearer('ana'))
      .send({ day, ambience: 'classic', liked: true });

    expect(before.today[0].toPredict).toEqual([marta]);
    expect(before.today[0].reveal.final).toBe(false);
    expect(before.today[0].reveal.votes).toEqual([{ memberId: league.youId, vote: first }]);
    expect(predicted.status).toBe(204);
    expect(byAna.body.code).toBe('league-day-not-answered');
    expect(after.today[0].toPredict).toEqual([]);
    expect(after.today[0].reveal.votes).toEqual([
      { memberId: league.youId, vote: first },
      { memberId: marta, vote: first },
    ]);
    expect(liked.status).toBe(204);
    expect(likedByAna.body.code).toBe('league-day-not-revealed');
  });

  it('should take a report of today’s dilemma once, and tell nobody else in the league', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);
    await joins(server, leagueId, 'luis', 'Luis');
    const report = {
      ambience: 'classic',
      reason: 'offensive',
      comment: 'Muy duro',
      language: 'es',
    };

    const reported = await request(server)
      .post(`/leagues/${leagueId}/reports`)
      .set('Authorization', bearer('luis'))
      .send(report);
    const again = await request(server)
      .post(`/leagues/${leagueId}/reports`)
      .set('Authorization', bearer('luis'))
      .send(report);
    const seenByLuis = await leagueOf(server, leagueId, 'luis');
    const seenByAna = await leagueOf(server, leagueId, 'ana');

    expect(reported.status).toBe(204);
    expect(again.body.code).toBe('dilemma-already-reported');
    expect(seenByLuis.body.today[0].reported).toBe(true);
    expect(seenByAna.body.today[0].reported).toBe(false);
  });

  it('should let only the founder take a member out and bring them back, and anyone leave', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);
    await joins(server, leagueId, 'luis', 'Luis');
    await joins(server, leagueId, 'marta', 'Marta');
    const { body: league } = await leagueOf(server, leagueId, 'ana');
    const memberId = (nickname: string) =>
      league.members.find((member: { nickname: string }) => member.nickname === nickname).memberId;

    const byLuis = await request(server)
      .post(`/leagues/${leagueId}/taken-out`)
      .set('Authorization', bearer('luis'))
      .send({ memberId: memberId('Marta') });
    const byAna = await request(server)
      .post(`/leagues/${leagueId}/taken-out`)
      .set('Authorization', bearer('ana'))
      .send({ memberId: memberId('Marta') });
    const martaComesBack = await joins(server, leagueId, 'marta', 'Marta');
    const broughtBack = await request(server)
      .delete(`/leagues/${leagueId}/taken-out/${memberId('Marta')}`)
      .set('Authorization', bearer('ana'));
    const left = await request(server)
      .delete(`/leagues/${leagueId}/members/me`)
      .set('Authorization', bearer('luis'));
    const after = await leagueOf(server, leagueId, 'ana');

    expect(byLuis.body.code).toBe('not-the-founder');
    expect(byAna.status).toBe(204);
    expect(martaComesBack.body.code).toBe('taken-out-of-the-league');
    expect(broughtBack.status).toBe(204);
    expect(left.status).toBe(204);
    expect(after.body.members.map(({ nickname }: { nickname: string }) => nickname)).toEqual([
      'Ana',
      'Marta',
    ]);
  });

  it('should let a member change their nickname and their avatar, never to the nickname of another', async () => {
    const server = await composedHttpServer();
    const leagueId = await anaFounds(server);
    await joins(server, leagueId, 'luis', 'Luis');
    const avatar = { face: 'face-07', hair: 'hair-49', color: 'coral' };

    const changed = await request(server)
      .patch(`/leagues/${leagueId}/members/me`)
      .set('Authorization', bearer('luis'))
      .send({ nickname: 'Luisito', avatar });
    const taken = await request(server)
      .patch(`/leagues/${leagueId}/members/me`)
      .set('Authorization', bearer('luis'))
      .send({ nickname: 'ana', avatar });
    const outsider = await request(server)
      .patch(`/leagues/${leagueId}/members/me`)
      .set('Authorization', bearer('marta'))
      .send({ nickname: 'Marta', avatar });
    const after = await leagueOf(server, leagueId, 'ana');

    expect(changed.status).toBe(204);
    expect(taken.body.code).toBe('nickname-in-the-league');
    expect(outsider.body.code).toBe('not-in-the-league');
    expect(after.body.members).toEqual(
      expect.arrayContaining([expect.objectContaining({ nickname: 'Luisito', avatar })]),
    );
  });

  it('should say a league that does not exist is no longer there', async () => {
    const server = await composedHttpServer();

    const response = await request(server)
      .get('/leagues/AAAAAAAAAAAAAAAAAAAAAA/preview')
      .set('Authorization', bearer('ana'));

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('league-not-found');
  });
});
