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

/** How the browser of the device takes notices, as PushSubscription.toJSON() gives it. */
export const PushSubscriptionDto = z.strictObject({
  endpoint: z.url({ protocol: /^https$/ }).max(2048),
  keys: z.strictObject({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(256),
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
