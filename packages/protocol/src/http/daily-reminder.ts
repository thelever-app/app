import { z } from 'zod';
import { LanguageDto } from '../client-messages.ts';
import { TimeZoneDto } from './daily-dilemma.ts';

/**
 * GET /daily-reminder: whether the daily reminder of the device is on, and the public key the
 * browser subscribes to the notices with; none where the server sends no notices.
 */
export const DailyReminderResponseDto = z.strictObject({
  on: z.boolean(),
  publicKey: z.string().min(1).nullable(),
});

/**
 * The push services of the browsers: Chrome and those built on it, Firefox, Safari and Edge. The
 * server sends its notices only there, never to an address a device made up.
 */
const PUSH_SERVICE =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

/** How the browser of the device takes notices, as PushSubscription.toJSON() gives it. */
export const PushSubscriptionDto = z.strictObject({
  endpoint: z.url({ protocol: /^https$/, hostname: PUSH_SERVICE }).max(2048),
  // In base64url: the public key of the browser, 65 bytes, and its secret, 16.
  keys: z.strictObject({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}=?$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}(==)?$/),
  }),
});

/** PUT /daily-reminder: the device turns the daily reminder on, with its clock and language. */
export const TurnOnDailyReminderRequestDto = z.strictObject({
  subscription: PushSubscriptionDto,
  timeZone: TimeZoneDto,
  language: LanguageDto,
});

export type DailyReminderResponseDto = z.infer<typeof DailyReminderResponseDto>;
export type PushSubscriptionDto = z.infer<typeof PushSubscriptionDto>;
export type TurnOnDailyReminderRequestDto = z.infer<typeof TurnOnDailyReminderRequestDto>;
