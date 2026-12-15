import { z } from 'zod';
import {
  AvatarDto,
  DistributionPredictionDto,
  NicknameDto,
  NicknameReportReasonDto,
} from '../client-messages.ts';
import { DailyAmbienceDto, DayDto } from './daily-dilemma.ts';

const Place = z.number().int().min(1);
const Points = z.number().int().min(0);

/** The nickname and avatar a player goes by in the world ranking, by the id it is reported with. */
export const WorldNicknameDto = z.strictObject({
  id: z.string().min(1),
  nickname: z.string().min(1),
  avatar: AvatarDto,
});

/** GET /world-ranking?day=…&ambience=…: the world ranking of the week of the day of the device. */
export const WorldRankingQueryDto = z.strictObject({ day: DayDto, ambience: DailyAmbienceDto });

export const WorldRankingResponseDto = z.strictObject({
  /** From Monday to Sunday. */
  week: z.strictObject({ from: DayDto, to: DayDto }),
  /** How many have world points this week. */
  players: z.number().int().min(0),
  /** Where the device stands this week; null without world points in it. */
  mine: z.strictObject({ place: Place, points: Points }).nullable(),
  /** The points of the prediction of today, which count when the day ends; null for none yet. */
  today: Points.nullable(),
  /** The world nickname of the device; null while it shows as anonymous. */
  nickname: WorldNicknameDto.nullable(),
  /** The first 20 places, ties included; a null nickname is anonymous. */
  first: z.array(
    z.strictObject({
      place: Place,
      points: Points,
      nickname: WorldNicknameDto.nullable(),
      yours: z.boolean(),
    }),
  ),
  /** Where the device finished last week, once it ended everywhere; null without points. */
  lastWeek: z.strictObject({ place: Place, players: z.number().int().min(1) }).nullable(),
});

/** PUT /world-ranking/nickname: the device chooses its world nickname and avatar, or changes them. */
export const ChooseWorldNicknameRequestDto = z.strictObject({
  nickname: NicknameDto,
  avatar: AvatarDto,
});

/** POST /world-ranking/reports: the device reports a world nickname it sees in the first 20. */
export const ReportWorldNicknameRequestDto = z.strictObject({
  nicknameId: z.string().min(1),
  reason: NicknameReportReasonDto,
  comment: z.string().max(280).optional(),
});

/**
 * GET /daily-dilemmas/world-prediction?day=…&ambience=…: whether to offer whoever answered the daily
 * dilemma in a league to predict how the world will split it.
 */
export const WorldPredictionOfferQueryDto = z.strictObject({
  day: DayDto,
  ambience: DailyAmbienceDto,
});

export const WorldPredictionOfferResponseDto = z.strictObject({ offered: z.boolean() });

/**
 * POST /daily-dilemmas/world-prediction: whoever answered the daily dilemma in a league predicts how
 * the world will split it, by the options of the original, as the league reads them.
 */
export const PredictTheWorldRequestDto = z.strictObject({
  day: DayDto,
  ambience: DailyAmbienceDto,
  worldPrediction: DistributionPredictionDto,
});

export type WorldNicknameDto = z.infer<typeof WorldNicknameDto>;
export type WorldRankingQueryDto = z.infer<typeof WorldRankingQueryDto>;
export type WorldRankingResponseDto = z.infer<typeof WorldRankingResponseDto>;
export type ChooseWorldNicknameRequestDto = z.infer<typeof ChooseWorldNicknameRequestDto>;
export type ReportWorldNicknameRequestDto = z.infer<typeof ReportWorldNicknameRequestDto>;
export type WorldPredictionOfferQueryDto = z.infer<typeof WorldPredictionOfferQueryDto>;
export type WorldPredictionOfferResponseDto = z.infer<typeof WorldPredictionOfferResponseDto>;
export type PredictTheWorldRequestDto = z.infer<typeof PredictTheWorldRequestDto>;
