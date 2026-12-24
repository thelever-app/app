import { z } from 'zod';
import {
  AmbienceDto,
  AmbienceOrCustomDto,
  AvatarDto,
  CategoryDto,
  DistributionPredictionDto,
  LanguageDto,
  NicknameDto,
  PlayedDilemmaIdsDto,
  ReportReasonDto,
  RoundCategoriesDto,
  RoundContentDto,
  withoutHiddenCharacters,
} from '../client-messages.ts';
import {
  type AmbienceSettingsDto,
  GroupDilemmaDto,
  TitleDto,
  TitleHolderDto,
} from '../server-messages.ts';

/** How long a sent game gives its members to answer: 24 hours, 3 days or 1 week. */
export const DeadlineHoursDto = z.union([z.literal(24), z.literal(72), z.literal(168)]);

/** How many each member of a sent game predicts (glossary, «Predicciones»). */
export const SentGamePredictionsDto = z.enum(['everyone', 'three-per-dilemma']);

/** From how many members, the sender too, a nominal game predicts 3 per dilemma unless set otherwise. */
export const MEMBERS_TO_PREDICT_THREE_PER_DILEMMA = 7;

const ANY = { age: 'any', compromising: 'any' } as const;
const ADULTS = { age: 'adults-only', compromising: 'any' } as const;
const COMPROMISING = { age: 'any', compromising: 'yes' } as const;
const BOTH = { age: 'adults-only', compromising: 'yes' } as const;

/** A sent game plays 5 dilemmas unless the sender sets others, and 8 at most. */
export const SENT_GAME_DILEMMAS = 5;
export const MAXIMUM_SENT_GAME_DILEMMAS = 8;

/** The first dilemmas of an ambience, as many as a sent game plays. */
function randomRounds(contents: readonly AmbienceSettingsDto['rounds'][number]['content'][]) {
  return contents
    .slice(0, SENT_GAME_DILEMMAS)
    .map((content) => ({ origin: 'random' as const, categories: null, content }));
}

/**
 * What each ambience sets, as the room server sets it: a sent game has no lobby for the server to
 * send it in, so the screen that sets one up reads it here.
 */
export const AMBIENCE_SETTINGS: Readonly<Record<z.infer<typeof AmbienceDto>, AmbienceSettingsDto>> =
  {
    classic: {
      variant: 'nominal',
      adultsOnly: false,
      compromisingDilemmas: false,
      rounds: randomRounds([ANY, ANY, ANY, ANY, ANY, ANY, ANY, ANY]),
    },
    'classic-no-filter': {
      variant: 'anonymous',
      adultsOnly: false,
      compromisingDilemmas: true,
      rounds: randomRounds([
        ANY,
        COMPROMISING,
        ANY,
        COMPROMISING,
        ANY,
        COMPROMISING,
        ANY,
        COMPROMISING,
      ]),
    },
    spicy: {
      variant: 'nominal',
      adultsOnly: true,
      compromisingDilemmas: false,
      rounds: randomRounds([ANY, ADULTS, ANY, ADULTS, ANY, ADULTS, ANY, ADULTS]),
    },
    'spicy-no-filter': {
      variant: 'anonymous',
      adultsOnly: true,
      compromisingDilemmas: true,
      rounds: randomRounds([ANY, COMPROMISING, ADULTS, BOTH, ANY, COMPROMISING, ADULTS, BOTH]),
    },
  };

/** At most 50 members, the sender too. */
export const MAXIMUM_MEMBERS = 50;

/**
 * How the device of the sender says when a sent game closes, in its language and on its clock, as
 * its message to the group says it («mañana a las 16:00»): the preview of the link says it too.
 */
export const DeadlineTextDto = z
  .string()
  .trim()
  .min(1)
  .max(60)
  // A chat shows it under the link of the app: nothing it would show other than it reads.
  .refine((text) => withoutHiddenCharacters(text) === text, 'invisible or control characters');

/** A round as the sender sets it: random, or of a specific dilemma; a sent game has no lobby. */
const SentGameRoundDto = z.discriminatedUnion('origin', [
  z.strictObject({
    origin: z.literal('random'),
    categories: RoundCategoriesDto,
    content: RoundContentDto,
  }),
  z.strictObject({ origin: z.literal('specific'), dilemmaId: z.string().min(1).max(200) }),
]);

/** POST /sent-games: whoever calls sends a game to their group. Who calls comes from their token. */
export const SendGameRequestDto = z.strictObject({
  nickname: NicknameDto,
  avatar: AvatarDto,
  /** The nicknames of the others, in the order the sender wrote them. */
  members: z
    .array(NicknameDto)
    .min(1)
    .max(MAXIMUM_MEMBERS - 1),
  ambience: AmbienceDto,
  /** The settings, only if the sender changed what the ambience sets. */
  settings: z
    .strictObject({
      variant: z.enum(['nominal', 'anonymous']),
      adultsOnly: z.boolean(),
      compromisingDilemmas: z.boolean(),
      newDilemmas: z.boolean(),
      rounds: z.array(SentGameRoundDto).min(1).max(MAXIMUM_SENT_GAME_DILEMMAS),
    })
    .optional(),
  deadlineHours: DeadlineHoursDto,
  /**
   * How many each member predicts: everyone, or 3 per dilemma, which only a nominal game may.
   * Everyone when it does not say, as a device with the app from before sends it.
   */
  predictions: SentGamePredictionsDto.default('everyone'),
  deadlineText: DeadlineTextDto,
  /** The name the sender gives the game, if any: it shows with who sent it, and in its preview. */
  name: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .refine((text) => withoutHiddenCharacters(text) === text, 'invisible or control characters')
    .optional(),
  dilemmaLanguage: LanguageDto,
  playedDilemmaIds: PlayedDilemmaIdsDto.optional(),
  /** Another to the same group, from the end of a sent game. */
  fromAnother: z.boolean().optional(),
  /**
   * Where its dilemma for the first round comes from: the daily dilemma, a room, a sent game, the
   * catalog or the page of a dilemma of the sender.
   */
  fromDilemma: z.enum(['daily', 'room', 'sent-game', 'catalog', 'my-dilemmas']).optional(),
});

export const SendGameResponseDto = z.strictObject({
  /** The id of its link: the only key to it. */
  sentGameId: z.string().min(1),
  deadlineAt: z.iso.datetime(),
});

/**
 * POST /rooms/:roomId/game-for-tomorrow: once the game of the room has ended, whoever calls sends
 * the group a game to go on tomorrow. The room sets the rest: who plays it and its settings.
 */
export const GoOnTomorrowRequestDto = z.strictObject({ deadlineText: DeadlineTextDto });

/** The game for tomorrow of the room: the one just sent, or the one another player sent first. */
export const GoOnTomorrowResponseDto = z.strictObject({
  sentGameId: z.string().min(1),
  deadlineAt: z.iso.datetime(),
  /** Who sent it. */
  senderNickname: z.string().min(1),
});

const MemberIdDto = z.string().min(1);
const VotePredictionsDto = z
  .array(z.strictObject({ playerId: MemberIdDto, vote: z.string().min(1) }))
  .max(MAXIMUM_MEMBERS - 1);

/** GET /sent-games/:sentGameId?language=: the language the device reads the dilemmas in. */
export const SentGameQueryDto = z.strictObject({ language: LanguageDto });

/** GET /sent-games/:sentGameId: what the device that calls sees of it. */
export const SentGameDto = z.strictObject({
  sentGameId: z.string().min(1),
  version: z.number().int().nonnegative(),
  sender: z.strictObject({ memberId: MemberIdDto, nickname: z.string().min(1) }),
  /** The name its sender gave it; none, and it is «Partida de Ana». */
  name: z.string().min(1).nullable(),
  settings: z.strictObject({
    ambience: AmbienceOrCustomDto,
    variant: z.enum(['nominal', 'anonymous']),
    adultsOnly: z.boolean(),
    compromisingDilemmas: z.boolean(),
    deadlineHours: DeadlineHoursDto,
    predictions: SentGamePredictionsDto,
  }),
  deadlineAt: z.iso.datetime(),
  closed: z.boolean(),
  /** When its result is deleted; null while open. */
  deletedAt: z.iso.datetime().nullable(),
  /** Whether the device may delete it: the one of the sender, while nobody else has answered. */
  canDelete: z.boolean(),
  dilemmaCount: z.number().int().positive(),
  /** The time of the server when it answered, so the screen can correct its own clock. */
  serverTime: z.iso.datetime(),
  members: z.array(
    z.strictObject({
      memberId: MemberIdDto,
      nickname: z.string().min(1),
      avatar: AvatarDto,
      claimed: z.boolean(),
      /** Whether the group no longer waits for them: they finished, or sit out. */
      finished: z.boolean(),
      /** Whether they sit out, on their own or because the sender stopped waiting for them. */
      sittingOut: z.boolean(),
      /** Whether the sender stopped waiting for them: only to the sender, null to the rest. */
      stoppedWaiting: z.boolean().nullable(),
      /** The dilemmas they have neither answered nor skipped: only to the sender, null to the rest. */
      dilemmasLeft: z.number().int().nonnegative().nullable(),
    }),
  ),
  /**
   * The member whose nickname is kept for the device, which played with it in the room the game
   * comes from: it claims it without choosing. Null otherwise, and once it claims one.
   */
  keptForYou: MemberIdDto.nullable(),
  /** The member the device claimed and its own part; null until it claims one. */
  you: z
    .strictObject({
      memberId: MemberIdDto,
      nextPosition: z.number().int().nonnegative().nullable(),
      /** Whether they sit out because the sender stopped waiting for them. */
      stoppedWaiting: z.boolean(),
      /** Whether they sit out: the group no longer waits for them. */
      sittingOut: z.boolean(),
      /** Whether the device may still let go of the nickname, not having played with it. */
      canLetGoOfNickname: z.boolean(),
      dilemmas: z.array(
        z.strictObject({
          dilemmaId: z.string().min(1),
          text: z.string().min(1),
          options: z
            .array(z.strictObject({ optionId: z.string().min(1), text: z.string().min(1) }))
            .min(1),
          category: CategoryDto,
          personInTheGap: MemberIdDto.nullable(),
          playersToPredict: z.array(MemberIdDto),
        }),
      ),
      answers: z.array(
        z.strictObject({
          dilemmaId: z.string().min(1),
          vote: z.string().min(1).nullable(),
          votePredictions: VotePredictionsDto,
          distributionPrediction: DistributionPredictionDto.nullable(),
          ready: z.boolean(),
        }),
      ),
      reports: z.array(z.strictObject({ dilemmaId: z.string().min(1), offensive: z.boolean() })),
    })
    .nullable(),
  /** Once closed, for who claimed a member: the reveal of each dilemma and the results. */
  result: z
    .strictObject({
      reveals: z.array(
        z.strictObject({
          position: z.number().int().nonnegative(),
          dilemmaId: z.string().min(1),
          distribution: z
            .array(
              z.strictObject({
                optionId: z.string().min(1),
                count: z.number().int().nonnegative(),
              }),
            )
            .nullable(),
          tooFewVotes: z.boolean(),
          voteCount: z.number().int().nonnegative(),
          didNotVoteCount: z.number().int().nonnegative(),
          votes: z.array(
            z.strictObject({ playerId: MemberIdDto, vote: z.string().min(1).nullable() }),
          ),
          votePredictions: z.array(
            z.strictObject({
              playerId: MemberIdDto,
              aboutId: MemberIdDto,
              vote: z.string().min(1),
              right: z.boolean(),
            }),
          ),
          personInTheGap: MemberIdDto.nullable(),
          personInTheGapHits: z
            .strictObject({
              right: z.number().int().nonnegative(),
              of: z.number().int().nonnegative(),
            })
            .nullable(),
          chosenBy: MemberIdDto.nullable(),
          yourDistributionPrediction: DistributionPredictionDto.nullable(),
          yourPoints: z.number().int().nonnegative().nullable(),
          youLiked: z.boolean(),
        }),
      ),
      ranking: z.array(
        z.strictObject({
          playerId: MemberIdDto,
          points: z.number().int().nonnegative(),
          position: z.number().int().positive(),
          mentalist: z.boolean(),
        }),
      ),
      titles: z.array(
        z.strictObject({
          title: TitleDto,
          winners: z.array(TitleHolderDto).min(1),
          runnersUp: z.array(TitleHolderDto),
        }),
      ),
      knownBestBy: z
        .strictObject({ playerIds: z.array(MemberIdDto), points: z.number().int().nonnegative() })
        .nullable(),
      mostDivisiveDilemma: GroupDilemmaDto.nullable(),
      mostUnanimousDilemma: GroupDilemmaDto.nullable(),
      didNotVote: z.array(
        z.strictObject({
          dilemmaId: z.string().min(1),
          reason: z.enum(['not-answered', 'reported', 'joined-late']),
        }),
      ),
    })
    .nullable(),
});

/**
 * GET /sent-games/:sentGameId/preview: who sent it, for the welcome of a device that opens its link
 * before its first access, as the preview of a room shows its host. Nothing of its members.
 */
export const SentGamePreviewResponseDto = z.strictObject({
  sender: z.strictObject({ nickname: z.string().min(1), avatar: AvatarDto }),
});

/**
 * GET /sent-games: the sent games where the device claimed a member, the sender's too, while they
 * are kept (glossary, «Tus partidas»): first those where it is its turn, then those whose result is
 * out, then those that wait for the others. With the time of the server, to say when each closes.
 */
export const YourSentGamesResponseDto = z.strictObject({
  sentGames: z.array(
    z.strictObject({
      sentGameId: z.string().min(1),
      name: z.string().min(1).nullable(),
      sender: z.strictObject({ nickname: z.string().min(1), avatar: AvatarDto }),
      state: z.enum(['your-turn', 'result', 'waiting']),
      dilemmaCount: z.number().int().positive(),
      dilemmasLeft: z.number().int().nonnegative(),
      /** The nicknames of the other members still to finish, in their order. */
      waitingFor: z.array(z.string().min(1)),
      finishedCount: z.number().int().nonnegative(),
      memberCount: z.number().int().positive(),
      deadlineAt: z.iso.datetime(),
    }),
  ),
  serverTime: z.iso.datetime(),
});

/** POST /sent-games/:sentGameId/members/:memberId/claim: the device claims that nickname. */
export const ClaimNicknameRequestDto = z.strictObject({
  /** The avatar the device chose for the member; without it, the member keeps theirs. */
  avatar: AvatarDto.optional(),
});

/** POST /sent-games/:sentGameId/members/:memberId/stop-waiting: the sender stops waiting for them. */
export const StopWaitingRequestDto = z.strictObject({
  /** Whether the sender confirmed that it closes the game, as nobody else is missing. */
  closing: z.boolean(),
});

/** PUT /sent-games/:sentGameId/answers/:dilemmaId: a complete answer, or a change to one. */
export const AnswerSentDilemmaRequestDto = z.strictObject({
  /** Null for the person in the gap, who does not vote the dilemma about them. */
  vote: z.string().min(1).nullable(),
  votePredictions: VotePredictionsDto.optional(),
  distributionPrediction: DistributionPredictionDto.optional(),
  ready: z.boolean().optional(),
  language: LanguageDto,
});

/** POST /sent-games/:sentGameId/reports: a member reports a dilemma, as in a room. */
export const ReportSentDilemmaRequestDto = z.strictObject({
  dilemmaId: z.string().min(1),
  reason: ReportReasonDto,
  comment: z.string().max(280).optional(),
  language: LanguageDto,
});

/** POST /sent-games/:sentGameId/skips: a member skips a dilemma they reported as offensive. */
export const SkipSentDilemmaRequestDto = z.strictObject({ dilemmaId: z.string().min(1) });

/** PUT /sent-games/:sentGameId/likes/:position: likes the dilemma of a reveal, or takes it back. */
export const LikeSentDilemmaRequestDto = z.strictObject({ liked: z.boolean() });

/**
 * POST /sent-games/:sentGameId/shares: a member shared its link, a reminder, or that the result is
 * ready.
 */
export const ShareSentGameRequestDto = z.strictObject({
  what: z.enum(['invitation', 'reminder', 'result']),
});

export type DeadlineHoursDto = z.infer<typeof DeadlineHoursDto>;
export type SentGamePredictionsDto = z.infer<typeof SentGamePredictionsDto>;
export type SendGameRequestDto = z.infer<typeof SendGameRequestDto>;
export type SendGameResponseDto = z.infer<typeof SendGameResponseDto>;
export type GoOnTomorrowRequestDto = z.infer<typeof GoOnTomorrowRequestDto>;
export type GoOnTomorrowResponseDto = z.infer<typeof GoOnTomorrowResponseDto>;
export type SentGameDto = z.infer<typeof SentGameDto>;
export type SentGamePreviewResponseDto = z.infer<typeof SentGamePreviewResponseDto>;
export type YourSentGamesResponseDto = z.infer<typeof YourSentGamesResponseDto>;
export type StopWaitingRequestDto = z.infer<typeof StopWaitingRequestDto>;
export type AnswerSentDilemmaRequestDto = z.infer<typeof AnswerSentDilemmaRequestDto>;
export type ReportSentDilemmaRequestDto = z.infer<typeof ReportSentDilemmaRequestDto>;
export type SkipSentDilemmaRequestDto = z.infer<typeof SkipSentDilemmaRequestDto>;
export type LikeSentDilemmaRequestDto = z.infer<typeof LikeSentDilemmaRequestDto>;
export type ShareSentGameRequestDto = z.infer<typeof ShareSentGameRequestDto>;
