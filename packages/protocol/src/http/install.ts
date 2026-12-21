import { z } from 'zod';

/** Where the player was offered to install TheLever: at the end of a game in a room. */
export const InstallOfferMomentDto = z.enum(['game-end']);

/** POST /install/offered and POST /install/accepted: the device offered it there; it installed it. */
export const InstallOfferRequestDto = z.strictObject({ moment: InstallOfferMomentDto });

export type InstallOfferMomentDto = z.infer<typeof InstallOfferMomentDto>;
export type InstallOfferRequestDto = z.infer<typeof InstallOfferRequestDto>;
