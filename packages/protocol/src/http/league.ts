import { z } from 'zod';
import {
  AvatarDto,
  CategoryDto,
  LanguageDto,
  NicknameDto,
  ReportReasonDto,
} from '../client-messages.ts';
import { DailyAmbienceDto, DayDto } from './daily-dilemma.ts';

/** The longest name a league takes. */
export const MAXIMUM_LEAGUE_NAME_LENGTH = 40;

/** The ambience of a league, chosen when it is founded: Classic or Spicy. */
export const LeagueAmbienceDto = DailyAmbienceDto;

const LeagueNameDto = z.string().trim().min(1).max(MAXIMUM_LEAGUE_NAME_LENGTH);

/** POST /leagues: whoever calls founds a league with their nickname and avatar. */
export const FoundLeagueRequestDto = z.strictObject({
  nickname: NicknameDto,
  avatar: AvatarDto,
  name: LeagueNameDto,
  ambience: LeagueAmbienceDto,
  /** The time zone of the device, as IANA names it. */
  timeZone: z.string().min(1).max(64),
});

export const FoundLeagueResponseDto = z.strictObject({ leagueId: z.string().min(1) });

/** POST /leagues/:leagueId/members: whoever opens its link joins with a nickname of their own. */
export const JoinLeagueRequestDto = z.strictObject({ nickname: NicknameDto, avatar: AvatarDto });

/** GET /leagues/:leagueId?language=…: what a member sees of the league. */
export const LeagueQueryDto = z.strictObject({ language: LanguageDto });

const VotePredictionDto = z.strictObject({
  playerId: z.string().min(1),
  vote: z.string().min(1),
});

/** POST /leagues/:leagueId/answers: a member answers the day of the league, once. */
export const AnswerLeagueDayRequestDto = z.strictObject({
  /** Null when the device already gave its vote of the day, alone or in another league. */
  optionId: z.string().min(1).nullable(),
  votePredictions: z.array(VotePredictionDto).max(49),
});

/** POST /leagues/:leagueId/reports: a member reports today’s dilemma of the league, once. */
export const ReportLeagueDilemmaRequestDto = z.strictObject({
  reason: ReportReasonDto,
  comment: z.string().max(280).optional(),
  language: LanguageDto,
});

/** PUT /leagues/:leagueId/likes: a member likes the dilemma of the reveal of a day, or takes it back. */
export const LikeLeagueDilemmaRequestDto = z.strictObject({ day: DayDto, liked: z.boolean() });

/** POST /leagues/:leagueId/taken-out: the founder takes a member out. */
export const TakeOutOfLeagueRequestDto = z.strictObject({ memberId: z.string().min(1) });

const Percentage = z.number().int().min(0).max(100);

const ReadingDto = z.strictObject({
  name: z.string().optional(),
  category: CategoryDto,
  language: LanguageDto,
  text: z.string(),
  options: z
    .array(z.strictObject({ optionId: z.string().min(1), text: z.string() }))
    .min(2)
    .max(4),
  world: z.discriminatedUnion('shown', [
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
    }),
  ]),
});

const DilemmaDto = z.strictObject({
  dilemmaId: z.string().min(1),
  version: z.number().int().min(1),
  optionIds: z.array(z.string().min(1)).min(2).max(4),
});

const RevealDto = z.strictObject({
  day: DayDto,
  dilemma: DilemmaDto,
  reading: ReadingDto,
  votes: z.array(z.strictObject({ memberId: z.string().min(1), vote: z.string().min(1) })),
  votePredictions: z.array(
    z.strictObject({
      memberId: z.string().min(1),
      playerId: z.string().min(1),
      vote: z.string().min(1),
    }),
  ),
  points: z.array(z.strictObject({ memberId: z.string().min(1), points: z.number().int().min(0) })),
  /** Whether the device has ever liked its dilemma. */
  youLiked: z.boolean(),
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
  ambience: LeagueAmbienceDto,
  timeZone: z.string().min(1),
  founderId: z.string().min(1),
  youId: z.string().min(1),
  members: z.array(MemberDto.extend({ inactive: z.boolean() })),
  takenOut: z.array(MemberDto),
  today: z
    .strictObject({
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
      /** Whether the device reported its dilemma; nobody else knows. */
      reported: z.boolean(),
      reveal: RevealDto.nullable(),
    })
    .nullable(),
  previous: RevealDto.nullable(),
  week: RankingDto,
  lastWeek: RankingDto,
  serverTime: z.iso.datetime(),
});

/** GET /leagues/:leagueId/preview: what whoever opens the link sees before joining. */
export const LeaguePreviewDto = z.strictObject({
  leagueId: z.string().min(1),
  name: z.string().min(1),
  ambience: LeagueAmbienceDto,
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
      ambience: LeagueAmbienceDto,
      answered: z.boolean(),
      missing: z.number().int().min(0),
      endsAt: z.iso.datetime().nullable(),
      revealReady: z.boolean(),
      /** Where the device stands in the week of the last day revealed; closed once it is over. */
      week: z.strictObject({
        position: z.number().int().min(1),
        points: z.number().int().min(0),
        closed: z.boolean(),
      }),
    }),
  ),
});

export type LeagueAmbienceDto = z.infer<typeof LeagueAmbienceDto>;
export type FoundLeagueRequestDto = z.infer<typeof FoundLeagueRequestDto>;
export type FoundLeagueResponseDto = z.infer<typeof FoundLeagueResponseDto>;
export type JoinLeagueRequestDto = z.infer<typeof JoinLeagueRequestDto>;
export type LeagueQueryDto = z.infer<typeof LeagueQueryDto>;
export type AnswerLeagueDayRequestDto = z.infer<typeof AnswerLeagueDayRequestDto>;
export type ReportLeagueDilemmaRequestDto = z.infer<typeof ReportLeagueDilemmaRequestDto>;
export type LikeLeagueDilemmaRequestDto = z.infer<typeof LikeLeagueDilemmaRequestDto>;
export type TakeOutOfLeagueRequestDto = z.infer<typeof TakeOutOfLeagueRequestDto>;
export type LeagueDto = z.infer<typeof LeagueDto>;
export type LeagueRevealDto = z.infer<typeof RevealDto>;
export type LeagueRankingDto = z.infer<typeof RankingDto>;
export type LeaguePreviewDto = z.infer<typeof LeaguePreviewDto>;
export type YourLeaguesResponseDto = z.infer<typeof YourLeaguesResponseDto>;
