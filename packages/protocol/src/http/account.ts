import { z } from 'zod';
import { LanguageDto } from '../client-messages.ts';

/**
 * POST /account/merge, called with the token of the account: the token of the device that signed
 * in to it, whose data follow the account.
 */
export const MergeDeviceRequestDto = z.strictObject({
  deviceToken: z.string().min(1),
});

/**
 * POST /account/sign-out, called with the token of the new identity of the device: the token of
 * the account it signed out of, taken before signing out.
 */
export const SignOutRequestDto = z.strictObject({
  accountToken: z.string().min(1),
});

/** The page of the web the link to sign in opens, the only one the room server sends it to. */
export const SIGN_IN_LINK_PATH = '/sign-in/link';

/**
 * POST /account/sign-in-link, called with the token of the device: the email to send the link to
 * sign in to its account, the language of the app, which the email is written in, and the address
 * of the app that opens the link, one of the origins of the web.
 */
export const SendSignInLinkRequestDto = z.strictObject({
  email: z.email().max(254),
  language: LanguageDto,
  linkUrl: z.url({ protocol: /^https?$/ }),
});

export type MergeDeviceRequestDto = z.infer<typeof MergeDeviceRequestDto>;
export type SignOutRequestDto = z.infer<typeof SignOutRequestDto>;
export type SendSignInLinkRequestDto = z.infer<typeof SendSignInLinkRequestDto>;
