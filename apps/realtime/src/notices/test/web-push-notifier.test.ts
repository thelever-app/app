import { describe, expect, it } from 'vitest';
import { WebPushError, type sendNotification } from 'web-push';
import { payloadOf, WebPushNotifier } from '../web-push-notifier.ts';

const KEYS = {
  publicKey: 'TestPublicKey',
  privateKey: 'TestPrivateKey',
  subject: 'mailto:test@example.com',
};
const SUBSCRIPTION = {
  endpoint: 'https://push.example/TestEndpoint',
  keys: { p256dh: 'TestP256dh', auth: 'TestAuth' },
};
const NOTICE = { language: 'es', question: 'TestQuestion', league: null };

function failingWith(statusCode: number): typeof sendNotification {
  return async () => {
    const error = Object.assign(new WebPushError('TestFailure'), { statusCode });
    throw error;
  };
}

describe('WebPushNotifier', () => {
  it('should send the notice with the keys of the server, for the evening only', async () => {
    const sent: unknown[][] = [];
    const notifier = new WebPushNotifier(KEYS, async (...args) => {
      sent.push(args);
      return { statusCode: 201, body: '', headers: {} };
    });

    expect(await notifier.send(SUBSCRIPTION, NOTICE)).toBe('sent');
    expect(sent).toEqual([
      [
        SUBSCRIPTION,
        JSON.stringify({
          title: 'Dilema del día',
          body: 'TestQuestion',
          url: '/app?from=daily-reminder',
        }),
        expect.objectContaining({ vapidDetails: KEYS, TTL: 14_400, topic: 'daily-dilemma' }),
      ],
    ]);
  });

  it('should tell a subscription that is no more from a failure to try again', async () => {
    expect(await new WebPushNotifier(KEYS, failingWith(410)).send(SUBSCRIPTION, NOTICE)).toBe(
      'gone',
    );
    expect(await new WebPushNotifier(KEYS, failingWith(404)).send(SUBSCRIPTION, NOTICE)).toBe(
      'gone',
    );
    await expect(
      new WebPushNotifier(KEYS, failingWith(500)).send(SUBSCRIPTION, NOTICE),
    ).rejects.toThrow(WebPushError);
  });

  it('should write the notice in the language of the device, with the league waiting in the title', () => {
    expect(
      payloadOf({ language: 'en', question: 'TestQuestion', league: 'Los del insti' }),
    ).toEqual({
      title: 'Los del insti is waiting for you',
      body: 'TestQuestion',
      url: '/app?from=daily-reminder',
    });
    expect(payloadOf({ language: 'pt-BR', question: 'TestQuestion', league: null }).title).toBe(
      'Dilema do dia',
    );
    expect(payloadOf({ language: 'ja', question: 'TestQuestion', league: null }).title).toBe(
      'Dilema del día',
    );
  });
});
