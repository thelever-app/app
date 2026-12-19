import { z } from 'zod';
import { AmbienceOrCustomDto, LanguageDto } from '../client-messages.ts';

/** Where the player was asked for feedback: at the end of a game, or at the daily result alone. */
export const FeedbackOfferMomentDto = z.enum(['game-end', 'daily-result']);

/** Where the player gave it: where they were asked, or from Settings. */
export const FeedbackMomentDto = z.enum([...FeedbackOfferMomentDto.options, 'settings']);

/** What the player would improve, from the list of the feedback. */
export const ImprovementDto = z.enum([
  'dilemmas',
  'predictions',
  'rules',
  'inviting',
  'errors',
  'other',
]);

/**
 * POST /feedback: what the player tells the team, a face from 1 to 5 and maybe what they would
 * improve and a comment.
 */
export const GiveFeedbackRequestDto = z.strictObject({
  rating: z.number().int().min(1).max(5),
  /** None from the webs installed before there was a list. */
  improvements: z.array(ImprovementDto).max(ImprovementDto.options.length).default([]),
  /** Measured without the spaces around it, as Feedback keeps it. */
  comment: z.string().trim().max(500).nullable(),
  moment: FeedbackMomentDto,
  language: LanguageDto,
  /** The ambience of the game or of the daily dilemma; none from Settings. */
  ambience: AmbienceOrCustomDto.nullable(),
  /** The version of the web that sends it, as its build names it; none where it has none. */
  webVersion: z.string().min(1).max(40).nullable(),
});

/** POST /feedback/offered: the device asked the player for feedback there. */
export const FeedbackOfferedRequestDto = z.strictObject({ moment: FeedbackOfferMomentDto });

export type FeedbackOfferMomentDto = z.infer<typeof FeedbackOfferMomentDto>;
export type FeedbackMomentDto = z.infer<typeof FeedbackMomentDto>;
export type ImprovementDto = z.infer<typeof ImprovementDto>;
export type GiveFeedbackRequestDto = z.infer<typeof GiveFeedbackRequestDto>;
export type FeedbackOfferedRequestDto = z.infer<typeof FeedbackOfferedRequestDto>;
