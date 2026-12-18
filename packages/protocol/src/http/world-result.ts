import { z } from 'zod';

/** POST /dilemmas/:publicId/vote: the option the caller votes alone, of the dilemma in that language. */
export const VoteAloneRequestDto = z.strictObject({ optionId: z.string().min(1) });

/** The query of the vote: `for=catalog` votes alone a dilemma the catalog shows, as its preview. */
export const VoteAloneQueryDto = z.strictObject({ for: z.literal('catalog').optional() });

export type VoteAloneRequestDto = z.infer<typeof VoteAloneRequestDto>;
export type VoteAloneQueryDto = z.infer<typeof VoteAloneQueryDto>;

/**
 * GET /dilemmas/:publicId/world-result?option=…&prediction=…: the option the device voted and the
 * share of the world it predicted for each option, as `optionId:share` separated by commas, which it
 * keeps and sends; neither is kept.
 */
export const WorldResultQueryDto = z.strictObject({
  option: z.string().min(1),
  /** `for=catalog` when it was voted alone from the catalog, as the vote. */
  for: z.literal('catalog').optional(),
  prediction: z
    .string()
    .regex(/^[^:,]+:\d{1,3}(,[^:,]+:\d{1,3}){1,3}$/)
    .transform((text) =>
      text.split(',').map((pair) => {
        const at = pair.lastIndexOf(':');
        return { optionId: pair.slice(0, at), share: Number(pair.slice(at + 1)) };
      }),
    ),
});

/** The prediction as the query of the world result carries it. */
export function predictionQueryOf(
  prediction: readonly { readonly optionId: string; readonly share: number }[],
): string {
  return prediction.map(({ optionId, share }) => `${optionId}:${share}`).join(',');
}

export type WorldResultQueryDto = z.input<typeof WorldResultQueryDto>;

const Percentage = z.number().int().min(0).max(100);

/** How the world voted the dilemma, as published once a day; no figures below 20 answers. */
export const WorldResultResponseDto = z.discriminatedUnion('shown', [
  z.strictObject({
    shown: z.literal(false),
    answers: z.number().int().min(0),
    /** The answers it needs to show its figures. */
    needed: z.number().int().min(1),
  }),
  z.strictObject({
    shown: z.literal(true),
    answers: z.number().int().min(20),
    options: z
      .array(z.strictObject({ optionId: z.string().min(1), percentage: Percentage }))
      .min(2)
      .max(4),
    /** The share of the option voted and the points of the prediction, as in an anonymous room. */
    yours: z.strictObject({ percentage: Percentage, points: Percentage }),
  }),
]);

export type WorldResultResponseDto = z.infer<typeof WorldResultResponseDto>;
