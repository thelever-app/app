import { z } from 'zod';
import {
  AvatarDto,
  CategoryDto,
  LanguageDto,
  NicknameDto,
  ReportReasonDto,
} from '../client-messages.ts';
import { TitleHolderDto } from '../server-messages.ts';
import { DailyAmbienceDto, DayDto, TimeZoneDto } from './daily-dilemma.ts';

/** The longest name a league takes. */
export const MAXIMUM_LEAGUE_NAME_LENGTH = 40;

/** The ambience of a daily dilemma a league plays: Classic or Spicy. */
export const LeagueAmbienceDto = DailyAmbienceDto;

/** The daily dilemmas a league plays, chosen when it is founded: one or both, each once. */
export const LeagueDailyDilemmasDto = z
  .array(LeagueAmbienceDto)
  .min(1)
  .max(2)
  .refine((ambiences) => new Set(ambiences).size === ambiences.length);

const LeagueNameDto = z.string().trim().min(1).max(MAXIMUM_LEAGUE_NAME_LENGTH);

/** POST /leagues: whoever calls founds a league with their nickname and avatar. */
export const FoundLeagueRequestDto = z.strictObject({
  nickname: NicknameDto,
  avatar: AvatarDto,
  name: LeagueNameDto,
  dailyDilemmas: LeagueDailyDilemmasDto,
  /** The time zone of the device, as IANA names it. */
  timeZone: z.string().min(1).max(64),
});

export const FoundLeagueResponseDto = z.strictObject({ leagueId: z.string().min(1) });

/** POST /leagues/:leagueId/members: whoever opens its link joins with a nickname of their own. */
export const JoinLeagueRequestDto = z.strictObject({ nickname: NicknameDto, avatar: AvatarDto });

/** PATCH /leagues/:leagueId/members/me: a member changes the nickname and the avatar the league sees. */
export const ChangeLeagueProfileRequestDto = z.strictObject({
  nickname: NicknameDto,
  avatar: AvatarDto,
});

/** GET /leagues/:leagueId?language=…: what a member sees of the league. */
export const LeagueQueryDto = z.strictObject({ language: LanguageDto });

const VotePredictionDto = z.strictObject({
  playerId: z.string().min(1),
  vote: z.string().min(1),
});

/** POST /leagues/:leagueId/answers: a member answers a daily dilemma of the league, once. */
export const AnswerLeagueDayRequestDto = z.strictObject({
  ambience: LeagueAmbienceDto,
  /** Null when the device already gave its vote of the day, alone or in another league. */
  optionId: z.string().min(1).nullable(),
  votePredictions: z.array(VotePredictionDto).max(49),
  /** The time zone and the language of the device, which the daily reminder follows. */
  timeZone: TimeZoneDto.optional(),
  language: LanguageDto.optional(),
});

/** Whether to offer the daily reminder: the first vote of the day of the player, in a league. */
export const AnswerLeagueDayResponseDto = z.strictObject({ offerReminder: z.boolean() });

/**
 * POST /leagues/:leagueId/predictions: a member who answered a daily dilemma of the day predicts
 * those who play and they had not predicted, as who joined after.
 */
export const PredictLeagueDayRequestDto = z.strictObject({
  day: DayDto,
  ambience: LeagueAmbienceDto,
  votePredictions: z.array(VotePredictionDto).min(1).max(49),
});

/** POST /leagues/:leagueId/reports: a member reports today’s dilemma of the league, once. */
export const ReportLeagueDilemmaRequestDto = z.strictObject({
  ambience: LeagueAmbienceDto,
  reason: ReportReasonDto,
  comment: z.string().max(280).optional(),
  language: LanguageDto,
});

/** PUT /leagues/:leagueId/likes: a member likes the dilemma of the reveal of a day, or takes it back. */
export const LikeLeagueDilemmaRequestDto = z.strictObject({
  day: DayDto,
  ambience: LeagueAmbienceDto,
  liked: z.boolean(),
});

/** POST /leagues/:leagueId/taken-out: the founder takes a member out. */
export const TakeOutOfLeagueRequestDto = z.strictObject({ memberId: z.string().min(1) });

const ReadingDto = z.strictObject({
  name: z.string().optional(),
  category: CategoryDto,
  language: LanguageDto,
  text: z.string(),
  options: z
    .array(z.strictObject({ optionId: z.string().min(1), text: z.string() }))
    .min(2)
    .max(4),
});

const DilemmaDto = z.strictObject({
  dilemmaId: z.string().min(1),
  version: z.number().int().min(1),
  optionIds: z.array(z.string().min(1)).min(2).max(4),
});

/**
 * What a member sees of the reveal of a daily dilemma of the league: so far while open, with the
 * votes of whom they predicted; everything once closed at midnight.
 */
const RevealDto = z.strictObject({
  day: DayDto,
  ambience: LeagueAmbienceDto,
  dilemma: DilemmaDto,
  reading: ReadingDto,
  /** Closed: the points count for the week. */
  final: z.boolean(),
  votes: z.array(z.strictObject({ memberId: z.string().min(1), vote: z.string().min(1) })),
  votePredictions: z.array(
    z.strictObject({
      memberId: z.string().min(1),
      playerId: z.string().min(1),
      vote: z.string().min(1),
    }),
  ),
  points: z.array(z.strictObject({ memberId: z.string().min(1), points: z.number().int().min(0) })),
  /** Once closed, the members who played that day and did not answer. */
  didNotAnswer: z.array(z.string().min(1)),
  /** Whether the device has ever liked its dilemma. */
  youLiked: z.boolean(),
});

/**
 * A title of the week won, in the order they are shown: those of a game but Imán de reacciones and
 * El Mentalista, which the Mentalist of the week is; with who holds it and comes right after.
 */
const WeekTitleDto = z.strictObject({
  title: z.enum(['almas-gemelas', 'verso-suelto', 'la-voz-del-grupo', 'enigma', 'libro-abierto']),
  winners: z.array(TitleHolderDto).min(1),
  runnersUp: z.array(TitleHolderDto),
});

const RankingDto = z.strictObject({
  monday: DayDto,
  sunday: DayDto,
  ranking: z.array(
    z.strictObject({
      playerId: z.string().min(1),
      points: z.number().int().min(0),
      position: z.number().int().min(1),
      mentalist: z.boolean(),
    }),
  ),
});

const MemberDto = z.strictObject({
  memberId: z.string().min(1),
  nickname: z.string().min(1),
  avatar: AvatarDto,
});

export const LeagueDto = z.strictObject({
  leagueId: z.string().min(1),
  name: z.string().min(1),
  dailyDilemmas: LeagueDailyDilemmasDto,
  timeZone: z.string().min(1),
  founderId: z.string().min(1),
  youId: z.string().min(1),
  members: z.array(
    MemberDto.extend({
      inactive: z.boolean(),
      /** They rest: the league does not wait for them until they answer. */
      resting: z.boolean(),
      /** The last day the member answered in the league, if any. */
      lastAnsweredOn: DayDto.nullable(),
    }),
  ),
  takenOut: z.array(MemberDto),
  /** Each daily dilemma the league plays today and was scheduled, classic first. */
  today: z.array(
    z.strictObject({
      ambience: LeagueAmbienceDto,
      day: DayDto,
      endsAt: z.iso.datetime(),
      dilemma: DilemmaDto,
      reading: ReadingDto,
      answered: z.array(z.string().min(1)),
      missing: z.array(z.string().min(1)),
      yourAnswer: z
        .strictObject({ vote: z.string().min(1), votePredictions: z.array(VotePredictionDto) })
        .nullable(),
      yourVoteOfTheDay: z.string().min(1).nullable(),
      /** Who plays and the device has not predicted since it answered, as who joined after. */
      toPredict: z.array(z.string().min(1)),
      /** Whether the device reported its dilemma; nobody else knows. */
      reported: z.boolean(),
      /** Once the device answered it, so far. */
      reveal: RevealDto.nullable(),
    }),
  ),
  /** Those of the day before, closed, while their answers are kept. */
  previous: z.array(RevealDto),
  week: RankingDto,
  lastWeek: RankingDto.extend({ justClosed: z.boolean(), titles: z.array(WeekTitleDto) }),
  serverTime: z.iso.datetime(),
});

/** GET /leagues/:leagueId/preview: what whoever opens the link sees before joining. */
export const LeaguePreviewDto = z.strictObject({
  leagueId: z.string().min(1),
  name: z.string().min(1),
  dailyDilemmas: LeagueDailyDilemmasDto,
  founder: z.string().min(1),
  members: z.array(z.strictObject({ nickname: z.string().min(1), avatar: AvatarDto })),
  full: z.boolean(),
  member: z.boolean(),
  takenOut: z.boolean(),
});

/** GET /leagues: the leagues of whoever calls, for the home. */
export const YourLeaguesResponseDto = z.strictObject({
  leagues: z.array(
    z.strictObject({
      leagueId: z.string().min(1),
      name: z.string().min(1),
      dailyDilemmas: LeagueDailyDilemmasDto,
      /** What is waiting in each daily dilemma the league plays today, classic first. */
      today: z.array(
        z.strictObject({
          ambience: LeagueAmbienceDto,
          answered: z.boolean(),
          missing: z.number().int().min(0),
          /** The nicknames of who plays it and the device has not predicted since it answered. */
          toPredict: z.array(z.string().min(1)),
        }),
      ),
      endsAt: z.iso.datetime().nullable(),
      /** Whether the reveal of the day before is ready. */
      revealReady: z.boolean(),
      /** Where the device stands in the week of the last day revealed; closed once it is over. */
      week: z.strictObject({
        position: z.number().int().min(1),
        points: z.number().int().min(0),
        closed: z.boolean(),
      }),
      /** Whether the device rests in the league, which does not wait for it. */
      resting: z.boolean(),
    }),
  ),
});

export type LeagueAmbienceDto = z.infer<typeof LeagueAmbienceDto>;
export type FoundLeagueRequestDto = z.infer<typeof FoundLeagueRequestDto>;
export type FoundLeagueResponseDto = z.infer<typeof FoundLeagueResponseDto>;
export type JoinLeagueRequestDto = z.infer<typeof JoinLeagueRequestDto>;
export type ChangeLeagueProfileRequestDto = z.infer<typeof ChangeLeagueProfileRequestDto>;
export type LeagueQueryDto = z.infer<typeof LeagueQueryDto>;
export type AnswerLeagueDayRequestDto = z.infer<typeof AnswerLeagueDayRequestDto>;
export type AnswerLeagueDayResponseDto = z.infer<typeof AnswerLeagueDayResponseDto>;
export type PredictLeagueDayRequestDto = z.infer<typeof PredictLeagueDayRequestDto>;
export type LeagueDailyDilemmasDto = z.infer<typeof LeagueDailyDilemmasDto>;
export type ReportLeagueDilemmaRequestDto = z.infer<typeof ReportLeagueDilemmaRequestDto>;
export type LikeLeagueDilemmaRequestDto = z.infer<typeof LikeLeagueDilemmaRequestDto>;
export type TakeOutOfLeagueRequestDto = z.infer<typeof TakeOutOfLeagueRequestDto>;
export type LeagueDto = z.infer<typeof LeagueDto>;
export type LeagueRevealDto = z.infer<typeof RevealDto>;
export type LeagueTodayDto = LeagueDto['today'][number];
export type LeagueRankingDto = z.infer<typeof RankingDto>;
export type LeagueWeekTitleDto = z.infer<typeof WeekTitleDto>;
export type LeaguePreviewDto = z.infer<typeof LeaguePreviewDto>;
export type YourLeaguesResponseDto = z.infer<typeof YourLeaguesResponseDto>;
