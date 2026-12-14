import { describe, expect, it } from 'vitest';
import { PushSubscriptionDto } from '../../http/daily-reminder.ts';

/** Test data: the keys of a browser, of the length the Web Push encryption needs. */
const KEYS = { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) };

describe('PushSubscriptionDto', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/TestToken',
    'https://updates.push.services.mozilla.com/wpush/v2/TestToken',
    'https://web.push.apple.com/TestToken',
    'https://wns2-par02p.notify.windows.com/w/?token=TestToken',
  ])('should take a subscription of the push service of a browser: %s', (endpoint) => {
    expect(PushSubscriptionDto.safeParse({ endpoint, keys: KEYS }).success).toBe(true);
  });

  it.each([
    'https://localhost:9000/TestPath',
    'https://10.0.0.5:8443/TestPath',
    'https://fcm.googleapis.com.example.com/TestPath',
    'https://example.com/fcm.googleapis.com',
    'http://fcm.googleapis.com/fcm/send/TestToken',
  ])('should refuse an endpoint that is no push service of a browser: %s', (endpoint) => {
    expect(PushSubscriptionDto.safeParse({ endpoint, keys: KEYS }).success).toBe(false);
  });

  it('should refuse keys the notices could not be encrypted with', () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/TestToken';

    expect(
      PushSubscriptionDto.safeParse({ endpoint, keys: { ...KEYS, p256dh: 'x' } }).success,
    ).toBe(false);
    expect(PushSubscriptionDto.safeParse({ endpoint, keys: { ...KEYS, auth: 'y' } }).success).toBe(
      false,
    );
  });
});
