import { z } from 'zod';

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

export type MergeDeviceRequestDto = z.infer<typeof MergeDeviceRequestDto>;
export type SignOutRequestDto = z.infer<typeof SignOutRequestDto>;
