import { z } from 'zod';

/** Where the player chose to share TheLever with another group: at the end of a game in a room. */
export const TheLeverShareMomentDto = z.enum(['game-end']);

/**
 * How it ended on the device: sent with its share sheet, which the player may close instead, or,
 * where there is none, copied, which the browser may refuse.
 */
export const TheLeverShareOutcomeDto = z.enum(['shared', 'copied', 'dismissed', 'refused']);

/** POST /thelever-shares: the player chose to share TheLever there, and that is how it ended. */
export const TheLeverSharedRequestDto = z.strictObject({
  moment: TheLeverShareMomentDto,
  outcome: TheLeverShareOutcomeDto,
});

export type TheLeverShareMomentDto = z.infer<typeof TheLeverShareMomentDto>;
export type TheLeverShareOutcomeDto = z.infer<typeof TheLeverShareOutcomeDto>;
export type TheLeverSharedRequestDto = z.infer<typeof TheLeverSharedRequestDto>;
