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

  it.each([400, 403, 404, 410])(
    'should tell a subscription the push service no longer takes (%i)',
    async (statusCode) => {
      const notifier = new WebPushNotifier(KEYS, failingWith(statusCode));

      expect(await notifier.send(SUBSCRIPTION, NOTICE)).toBe('gone');
    },
  );

  it.each([
    ['a failure of the push service', failingWith(500)],
    ['too many notices at once', failingWith(429)],
    [
      'keys the notice cannot be encrypted with',
      async () => {
        throw new Error('TestEncryptionFailure');
      },
    ],
  ])('should say the notice failed, to try another day, with %s', async (_, send) => {
    const notifier = new WebPushNotifier(KEYS, send as typeof sendNotification);

    expect(await notifier.send(SUBSCRIPTION, NOTICE)).toBe('failed');
  });

  it('should give up a notice the push service takes too long to take', async () => {
    const notifier = new WebPushNotifier(KEYS, () => new Promise(() => undefined), 10);

    expect(await notifier.send(SUBSCRIPTION, NOTICE)).toBe('failed');
  });

  it('should write the notice in the language of the device, with the league waiting in the title', () => {
    expect(
      payloadOf({ language: 'en', question: 'TestQuestion', league: 'Los del insti' }),
    ).toEqual({
      title: 'Los del insti is waiting for you',
      body: 'TestQuestion',
      url: '/app?from=daily-reminder',
    });
    expect(payloadOf({ language: 'en', question: 'TestQuestion', league: 'A$&B' }).title).toBe(
      'A$&B is waiting for you',
    );
    expect(payloadOf({ language: 'pt-BR', question: 'TestQuestion', league: null }).title).toBe(
      'Dilema do dia',
    );
    expect(payloadOf({ language: 'ja', question: 'TestQuestion', league: null }).title).toBe(
      'Dilema del día',
    );
  });
});
