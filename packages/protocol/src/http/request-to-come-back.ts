import { z } from 'zod';

/**
 * POST, GET and DELETE /rooms/:roomId/requests-to-come-back: who was expelled asks to come back,
 * asks how it goes, which keeps the request alive, or stops asking. Who calls comes from their token.
 */
export const RequestToComeBackResponseDto = z.strictObject({
  /** Waiting for the host, let back in, not let in for this game, or no request. */
  status: z.enum(['waiting', 'let-in', 'refused', 'none']),
  /** Whether being let in took the player into a game in progress, which the screen tells them. */
  joinedLate: z.boolean(),
});

export type RequestToComeBackResponseDto = z.infer<typeof RequestToComeBackResponseDto>;
