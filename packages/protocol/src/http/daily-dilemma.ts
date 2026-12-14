import { z } from 'zod';
import { CategoryDto, DistributionPredictionDto, LanguageDto } from '../client-messages.ts';

/** A day as a device or a league names it, in its time zone. */
export const DayDto = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The two daily dilemmas of each day: the classic one for everyone, the spicy one from 18. */
export const DailyAmbienceDto = z.enum(['classic', 'spicy']);

const Percentage = z.number().int().min(0).max(100);

/** How the world voted a dilemma, as published once a day; no figures below 20 answers. */
export const WorldOutcomeDto = z.discriminatedUnion('shown', [
  z.strictObject({
    shown: z.literal(false),
    answers: z.number().int().min(0),
    needed: z.number().int().min(1),
  }),
  z.strictObject({
    shown: z.literal(true),
    answers: z.number().int().min(1),
    options: z
      .array(z.strictObject({ optionId: z.string().min(1), percentage: Percentage }))
      .min(2)
      .max(4),
    /** The share of the option voted and the points of the prediction, if there was one. */
    yours: z.strictObject({ percentage: Percentage, points: Percentage.nullable() }).optional(),
  }),
]);

/** GET /daily-dilemmas?day=…&language=…: the daily dilemmas of the day of the device. */
export const DailyDilemmasQueryDto = z.strictObject({ day: DayDto, language: LanguageDto });

export const DailyDilemmaDto = z.strictObject({
  ambience: DailyAmbienceDto,
  /** The original, which a league plays and the world result counts. */
  dilemmaId: z.string().min(1),
  version: z.number().int().min(1),
  publicId: z.string().min(1),
  name: z.string().optional(),
  category: CategoryDto,
  language: LanguageDto,
  text: z.string(),
  options: z
    .array(z.strictObject({ optionId: z.string().min(1), text: z.string() }))
    .min(2)
    .max(4),
  yours: z
    .strictObject({
      optionId: z.string().min(1),
      /** The share of the world predicted for each option; null for a vote given in a league. */
      worldPrediction: DistributionPredictionDto.nullable(),
      world: WorldOutcomeDto,
    })
    .nullable(),
});

export const DailyDilemmasResponseDto = z.strictObject({
  dilemmas: z.array(DailyDilemmaDto).max(2),
});

/** A time zone as IANA names it, such as `Europe/Madrid`. */
export const TimeZoneDto = z.string().min(1).max(64);

/**
 * GET /daily-dilemmas/classic?day=…&language=…: the classic daily dilemma of the day of a device, as
 * anyone sees it without playing, for the widget of other websites: no vote nor world result.
 */
export const DailyClassicDilemmaQueryDto = DailyDilemmasQueryDto;

export const DailyClassicDilemmaResponseDto = z.strictObject({
  /** None on a day with no classic dilemma scheduled. */
  dilemma: z
    .strictObject({
      language: LanguageDto,
      text: z.string(),
      options: z
        .array(z.strictObject({ optionId: z.string().min(1), text: z.string() }))
        .min(2)
        .max(4),
    })
    .nullable(),
});

/**
 * POST /daily-dilemmas/votes: the device votes a daily dilemma alone and predicts the share of the
 * world for each option, as in an anonymous room. Its time zone, which the daily reminder follows.
 */
export const CastDailyVoteRequestDto = z.strictObject({
  day: DayDto,
  ambience: DailyAmbienceDto,
  language: LanguageDto,
  optionId: z.string().min(1),
  worldPrediction: DistributionPredictionDto,
  timeZone: TimeZoneDto.optional(),
});

/** The daily dilemmas of the day after the vote, and whether to offer the daily reminder. */
export const CastDailyVoteResponseDto = DailyDilemmasResponseDto.extend({
  offerReminder: z.boolean(),
});

export type DailyAmbienceDto = z.infer<typeof DailyAmbienceDto>;
export type WorldOutcomeDto = z.infer<typeof WorldOutcomeDto>;
export type DailyDilemmasQueryDto = z.infer<typeof DailyDilemmasQueryDto>;
export type DailyDilemmaDto = z.infer<typeof DailyDilemmaDto>;
export type DailyDilemmasResponseDto = z.infer<typeof DailyDilemmasResponseDto>;
export type DailyClassicDilemmaQueryDto = z.infer<typeof DailyClassicDilemmaQueryDto>;
export type DailyClassicDilemmaResponseDto = z.infer<typeof DailyClassicDilemmaResponseDto>;
export type CastDailyVoteRequestDto = z.infer<typeof CastDailyVoteRequestDto>;
export type CastDailyVoteResponseDto = z.infer<typeof CastDailyVoteResponseDto>;
