import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, composedHttpServer } from '../support/room-server.ts';

type Server = Awaited<ReturnType<typeof composedHttpServer>>;

/** Today for a device in UTC: today somewhere, as the server asks. */
const TODAY = new Date().toISOString().slice(0, 10);

const SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/TestEndpoint',
  keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) },
};

async function votesTheClassic(server: Server, identity: string, timeZone?: string) {
  const { body } = await request(server)
    .get(`/daily-dilemmas?day=${TODAY}&language=es`)
    .set('Authorization', bearer(identity));
  const classic = body.dilemmas.find(
    ({ ambience }: { ambience: string }) => ambience === 'classic',
  );
  return request(server)
    .post('/daily-dilemmas/votes')
    .set('Authorization', bearer(identity))
    .send({
      day: TODAY,
      ambience: 'classic',
      language: 'es',
      optionId: classic.options[0].optionId,
      worldPrediction: classic.options.map(({ optionId }: { optionId: string }, at: number) => ({
        optionId,
        share: at === 0 ? 100 : 0,
      })),
      ...(timeZone !== undefined && { timeZone }),
    });
}

async function reminderOf(server: Server, identity: string) {
  return request(server).get('/daily-reminder').set('Authorization', bearer(identity));
}

describe('The routes of the daily reminder', () => {
  it('should offer it with the first vote alone that brings the clock of the device', async () => {
    const server = await composedHttpServer();

    const voted = await votesTheClassic(server, 'ana', 'Europe/Madrid');

    expect(voted.status).toBe(201);
    expect(voted.body.offerReminder).toBe(true);
    expect((await votesTheClassic(server, 'luis')).body.offerReminder).toBe(false);
  });

  it('should offer it with the first answer in a league that brings the device, once', async () => {
    const server = await composedHttpServer();
    const founded = await request(server)
      .post('/leagues')
      .set('Authorization', bearer('ana'))
      .send({
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
        name: 'Los del insti',
        dailyDilemmas: ['classic'],
        timeZone: 'UTC',
      });
    const leagueId = founded.body.leagueId as string;
    const { body: league } = await request(server)
      .get(`/leagues/${leagueId}?language=es`)
      .set('Authorization', bearer('ana'));
    const [first] = league.today[0].dilemma.optionIds;

    const answered = await request(server)
      .post(`/leagues/${leagueId}/answers`)
      .set('Authorization', bearer('ana'))
      .send({
        ambience: 'classic',
        optionId: first,
        votePredictions: [],
        timeZone: 'Europe/Madrid',
        language: 'es',
      });

    expect(answered.status).toBe(200);
    expect(answered.body).toEqual({ offerReminder: true });
    expect((await reminderOf(server, 'ana')).body.on).toBe(false);
  });

  it('should refuse a time zone IANA does not know', async () => {
    const server = await composedHttpServer();

    const voted = await votesTheClassic(server, 'ana', 'Europe/Atlantis');

    expect(voted.status).toBe(400);
    expect(voted.body.code).toBe('invalid-time-zone');
  });

  it('should turn it on and off, and give the public key of the notices', async () => {
    const server = await composedHttpServer({ noticesPublicKey: 'TestPublicKey' });

    const before = await reminderOf(server, 'ana');
    const turnedOn = await request(server)
      .put('/daily-reminder')
      .set('Authorization', bearer('ana'))
      .send({ subscription: SUBSCRIPTION, timeZone: 'Europe/Madrid', language: 'es' });
    const on = await reminderOf(server, 'ana');
    const opened = await request(server)
      .post('/daily-reminder/opened')
      .set('Authorization', bearer('ana'));
    const turnedOff = await request(server)
      .delete('/daily-reminder')
      .set('Authorization', bearer('ana'));
    const off = await reminderOf(server, 'ana');

    expect(before.body).toEqual({ on: false, publicKey: 'TestPublicKey' });
    expect(turnedOn.status).toBe(204);
    expect(on.body).toEqual({ on: true, publicKey: 'TestPublicKey' });
    expect(opened.status).toBe(204);
    expect(turnedOff.status).toBe(204);
    expect(off.body).toEqual({ on: false, publicKey: 'TestPublicKey' });
  });

  it('should give no public key where the server sends no notices', async () => {
    const server = await composedHttpServer();

    expect((await reminderOf(server, 'ana')).body).toEqual({ on: false, publicKey: null });
  });

  it('should refuse a subscription that is not of a push service over https', async () => {
    const server = await composedHttpServer();

    const turnedOn = await request(server)
      .put('/daily-reminder')
      .set('Authorization', bearer('ana'))
      .send({
        subscription: {
          ...SUBSCRIPTION,
          endpoint: 'http://fcm.googleapis.com/fcm/send/TestEndpoint',
        },
        timeZone: 'Europe/Madrid',
        language: 'es',
      });

    expect(turnedOn.status).toBe(400);
    expect(turnedOn.body.code).toBe('invalid-message');
  });
});
