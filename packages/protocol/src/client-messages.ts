import { AVATAR_FACES, AVATAR_HAIRS, PLAYER_COLORS } from '@thelever-app/avatar';
import { z } from 'zod';

/**
 * The version of this contract. Client and server agree on it once, when the connection opens.
 * 2 since App Check: a client of 1 could not read the error that turns it down. 3 since the lobby:
 * a connection is to a room, not to a game. 5 since the game by rounds: predictions, the time
 * per dilemma, the reveal of each dilemma, moving on, leaving and reporting. 6 since the avatar
 * before entering: an avatar is refused only to someone with the same nickname. 7 since joining
 * a game in progress: a dilemma already revealed when the player joined is "did not vote" too.
 * 8 since the rounds of the room. 9 since the distribution prediction: an answer of an anonymous
 * room carries it and Ready, and the game has its results and its end. 10 since the person in the
 * gap predicts without voting: their answer has no vote, nobody predicts them and the reveal says
 * how many votes they guessed. 11 since the end of the game: the results of a nominal room screen
 * by screen with their titles, reactions, likes, the cards and the rematch. 12 since taking back
 * a like: `unlike-dilemma`. 13 since the first access: nobody creates or joins a room before it,
 * and nobody under 18 joins a room for adults (`adults-only-room`). 14 since the ambiences: a
 * room is created with one, the host chooses another (`choose-ambience`), compromising dilemmas
 * and the content of each random round, nothing for adults with a minor in the room
 * (`minor-in-room`), and leaving the lobby. 15 since the content of a round in two parts, its age and
 * whether compromising: the room state gives the host what each ambience sets, which they save as
 * settings, and nobody chooses an ambience apart. 16 since moderation: a report of a dilemma
 * says the language it was read in and may say it may be illegal, and a player reports the
 * nickname of another (`report-nickname`). 17 since a player changes their nickname in the lobby
 * too (`change-profile`, for `change-avatar`), and the host answers who asks to come back after
 * being expelled (`answer-request-to-come-back`), whom the room state gives them. 18 since an
 * anonymous room has titles of its own (`ojo-de-halcon`, with the dilemma of its points, and
 * `el-rayo`) and the results give the dilemma that united the group the most. 19 since the avatar
 * is a face, a hair and a colour: thirty faces and sixty hairs, and `change-profile` carries
 * the hair. 20 since sixteen more faces, those of Notionists on the head of Open Peeps. 21
 * since the state of the game says its ambience, for a dilemma of it to be sent to another group.
 * 22 since any player changes the rounds in the lobby (`change-rounds`), whose origins are random,
 * specific and new: only who put the dilemma of a round sees it, the host empties any round, the
 * host chooses an ambience in the settings, which have no rounds, and the reveal says whether a
 * dilemma is private. 23 since any player reveals the dilemma early, moves everyone on and starts
 * the rematch: what revealed a dilemma early is `early`, no longer `host`, and the round says who
 * did (`revealedEarlyBy`). 24 since the state of a game that ended says the game for tomorrow of
 * the room (`gameForTomorrow`): who it is for and, once a player sent it, who and until when. 25
 * since the time per dilemma of a room is 45, 90, 120 or 180 seconds.
 */
export const CONTRACT_VERSION = 25;

/**
 * Where the nickname of the person in the gap "someone in the group" goes, in the text of a
 * dilemma and of its options; the game state says who it is.
 */
export const GAP_MARKER = '{gap}';

/** The most dilemmas a device says its player played: more than the catalog will have for a while. */
export const MAXIMUM_PLAYED_DILEMMAS = 2000;

/**
 * The dilemmas of the catalog the device of the player played. It sends them on entering a room,
 * only to put the games together with, so the room does not play them again, and on searching the
 * catalog for those not played yet, only to leave them out.
 */
export const PlayedDilemmaIdsDto = z.array(z.string().min(1).max(200)).max(MAXIMUM_PLAYED_DILEMMAS);

/** The languages a player can read the dilemmas in. */
export const LanguageDto = z.enum(['es', 'en', 'fr', 'de', 'it', 'pt', 'ca']);

/** The categories of the dilemmas, from the closed list of the glossary, in the order the screens offer them. */
export const CategoryDto = z.enum([
  'life-and-death',
  'honesty',
  'loyalty',
  'justice',
  'love-and-relationships',
  'work-and-money',
  'technology-and-the-future',
]);

/** The faces of the avatars, from a closed list; the web keeps how each one is drawn. */
export const AvatarFaceDto = z.enum(AVATAR_FACES);

/** The hairs of the avatars, hats included, from a closed list; the web keeps how each one is drawn. */
export const AvatarHairDto = z.enum(AVATAR_HAIRS);

/** The colours of the players, the `player-*` colours of the design. */
export const PlayerColorDto = z.enum(PLAYER_COLORS);

/** The longest nickname a player may choose: the screens stop there, and so does the room server. */
export const NICKNAME_MAX_LENGTH = 20;

/**
 * Control, invisible and direction characters, which would let a nickname look like another or turn
 * the text around it. Some stay, because a nickname needs them: the joiners of emojis (U+200D, so 👩‍💻)
 * and of Persian (U+200C), and the tags of the flags of England, Scotland and Wales.
 */
const HIDDEN_CHARACTERS = /[\p{Cc}\p{Co}\p{Cs}]|(?!\u200c|\u200d|[\u{e0020}-\u{e007f}])\p{Cf}/gu;

/** The nickname without the characters it may not have, as a form keeps it while it is written. */
export function withoutHiddenCharacters(nickname: string): string {
  return nickname.replace(HIDDEN_CHARACTERS, '');
}

/** The nickname a player chooses to create or join a room. */
export const NicknameDto = z
  .string()
  .min(1)
  .max(NICKNAME_MAX_LENGTH)
  .refine(
    (nickname) => withoutHiddenCharacters(nickname) === nickname,
    'invisible or control characters',
  );

/** A face, a hair and a colour, each chosen apart. */
export const AvatarDto = z.strictObject({
  face: AvatarFaceDto,
  hair: AvatarHairDto,
  color: PlayerColorDto,
});

/** The presets of a room: Classic, Classic no filter, Spicy and Spicy no filter. */
export const AmbienceDto = z.enum(['classic', 'classic-no-filter', 'spicy', 'spicy-no-filter']);

/** The ambience whose configuration a room has, or custom. */
export const AmbienceOrCustomDto = z.enum([...AmbienceDto.options, 'custom']);

/** The configuration of a room apart from its rounds, which the game copies when it starts. */
export const RoomSettingsDto = z.strictObject({
  variant: z.enum(['nominal', 'anonymous']),
  adultsOnly: z.boolean(),
  /** Whether the games may include compromising dilemmas: only in an anonymous room. */
  compromisingDilemmas: z.boolean(),
  timePerDilemmaSeconds: z.union([z.literal(45), z.literal(90), z.literal(120), z.literal(180)]),
  /** Whether the random rounds keep room for dilemmas in exploration. */
  newDilemmas: z.boolean(),
});

/**
 * The fewest players a game starts with, by the variant of its room, as the room server checks
 * it: the screens show it without asking.
 */
export const MINIMUM_PLAYERS: Readonly<Record<RoomSettingsDto['variant'], number>> = {
  nominal: 2,
  anonymous: 3,
};

/** The variant each ambience sets, whose minimum of players its badge shows. */
export const VARIANT_OF_AMBIENCE: Readonly<Record<AmbienceDto, RoomSettingsDto['variant']>> = {
  classic: 'nominal',
  'classic-no-filter': 'anonymous',
  spicy: 'nominal',
  'spicy-no-filter': 'anonymous',
};

/** The id of a round in its room, which it keeps when the host adds or removes others. */
export const RoundIdDto = z.number().int().positive().max(32_767);

/** A game plays from 1 to 12 rounds. */
export const MAXIMUM_ROUNDS = 12;

/** The categories of a random round: one, several or all; null, every one. */
export const RoundCategoriesDto = z
  .array(CategoryDto)
  .min(1)
  .max(CategoryDto.options.length)
  .nullable();

/** The minimum age a random round asks of its dilemma: any, 16 or 18. */
export const ContentAgeDto = z.enum(['any', 'from-16', 'adults-only']);

/** Whether a random round asks for a compromising dilemma: any, no or yes. */
export const ContentCompromisingDto = z.enum(['any', 'no', 'yes']);

/** What the dilemma of a random round must be besides its categories. */
export const RoundContentDto = z.strictObject({
  age: ContentAgeDto,
  compromising: ContentCompromisingDto,
});

/** A round as a player sets it, with where its dilemma comes from; one without an id is a new one. */
export const RoundSettingsDto = z.discriminatedUnion('origin', [
  z.strictObject({
    id: RoundIdDto.optional(),
    origin: z.literal('random'),
    categories: RoundCategoriesDto,
    content: RoundContentDto,
  }),
  z.strictObject({ id: RoundIdDto.optional(), origin: z.literal('specific') }),
  z.strictObject({ id: RoundIdDto.optional(), origin: z.literal('new') }),
]);

/**
 * The W3C trace context of a command, so its trace starts on the device that sent it. Only ids
 * and the sampled flag: nothing else about the device travels with it.
 */
export const TraceparentDto = z.string().regex(/^00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$/);

/**
 * The first message on every connection, and again after each reconnection.
 * Nothing travels in the URL, so the token never ends up in the request logs.
 */
export const ConnectDto = z.strictObject({
  type: z.literal('connect'),
  contractVersion: z.number().int().positive(),
  /** The Firebase ID token of the player. The server takes the player from it. */
  token: z.string().min(1),
  /** The Firebase App Check token of the device, the proof that it is the app; none locally. */
  appCheckToken: z.string().min(1).optional(),
  /** The room the player joined; its game in progress, if any, comes with it. */
  roomId: z.string().min(1),
  language: LanguageDto,
  traceparent: TraceparentDto.optional(),
});

/**
 * In an anonymous room, the share of the group, in steps of 5 %, the player believes chose each
 * option of a dilemma, which add up to 100: one for each option, at most 4.
 */
export const DistributionPredictionDto = z
  .array(z.strictObject({ optionId: z.string().min(1), share: z.number().int().min(0).max(100) }))
  .min(2)
  .max(4);

/**
 * The player answers a dilemma, or changes an answer they already gave.
 * Who answers and in which game come from the connection, never from the message.
 */
export const AnswerDilemmaDto = z.strictObject({
  type: z.literal('answer-dilemma'),
  dilemmaId: z.string().min(1),
  /** Null for the person in the gap, who does not vote the dilemma about them. */
  vote: z.string().min(1).nullable(),
  /**
   * In a nominal room, the vote predictions made so far, sent again with every change: at most one
   * about each of the other players of a room of 50.
   */
  votePredictions: z
    .array(z.strictObject({ playerId: z.string().min(1), vote: z.string().min(1) }))
    .max(49)
    .optional(),
  distributionPrediction: DistributionPredictionDto.optional(),
  /** In an anonymous room, the player pressed Ready: the prediction is done. */
  ready: z.boolean().optional(),
  traceparent: TraceparentDto.optional(),
});

/** A player reveals the dilemma of the round without waiting for everyone, at any moment of its decision phase. */
export const RevealEarlyDto = z.strictObject({
  type: z.literal('reveal-early'),
  traceparent: TraceparentDto.optional(),
});

/**
 * The position of the round whose reveal the player moves on from or, from a screen of the game
 * results, the number of rounds plus the number of that screen, so two at once move one step.
 */
const FromPositionDto = z.number().int().nonnegative();

/**
 * From the reveal of a round, a player takes everyone to the next one without waiting for them to
 * be ready; from the last one, to the first screen of the game results; from each, to the next;
 * and from the last, to the end of the game.
 */
export const MoveOnDto = z.strictObject({
  type: z.literal('move-on'),
  fromPosition: FromPositionDto,
  traceparent: TraceparentDto.optional(),
});

/**
 * Any player is ready to move on from the reveal of a round or from a screen of the game results;
 * once every connected player is, everyone moves on.
 */
export const GetReadyToMoveOnDto = z.strictObject({
  type: z.literal('ready-to-move-on'),
  fromPosition: FromPositionDto,
  traceparent: TraceparentDto.optional(),
});

/** One emoji, any of them, as the keyboard of the phone writes it; the server checks it is one. */
export const EmojiDto = z.string().min(1).max(32);

/**
 * In the reveal of a round, the player reacts to its dilemma or, in a nominal room, to the vote of
 * a player, their own too; a new reaction to the same thing takes the place of the one before.
 */
export const ReactDto = z.strictObject({
  type: z.literal('react'),
  /** The position of the round whose reveal the player reacts in, so a late one is lost. */
  position: z.number().int().nonnegative(),
  target: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('dilemma') }),
    z.strictObject({ kind: z.literal('vote'), playerId: z.string().min(1) }),
  ]),
  emoji: EmojiDto,
  traceparent: TraceparentDto.optional(),
});

/** In the reveal of a round, the player gives «Buen dilema» to its dilemma, once in all. */
export const LikeDilemmaDto = z.strictObject({
  type: z.literal('like-dilemma'),
  position: z.number().int().nonnegative(),
  traceparent: TraceparentDto.optional(),
});

/** In the reveal of a round, the player takes back the «Buen dilema» they gave to its dilemma. */
export const UnlikeDilemmaDto = z.strictObject({
  type: z.literal('unlike-dilemma'),
  position: z.number().int().nonnegative(),
  traceparent: TraceparentDto.optional(),
});

/** Once the game has ended, a player takes who is still in the room to the lobby of a new one. */
export const StartRematchDto = z.strictObject({
  type: z.literal('start-rematch'),
  traceparent: TraceparentDto.optional(),
});

/** The host restarts the game in its rounds, taking who is still in the room to a new lobby. */
export const RestartGameDto = z.strictObject({
  type: z.literal('restart-game'),
  traceparent: TraceparentDto.optional(),
});

/**
 * The player leaves the room on purpose: from the game in progress, keeping their place, or from
 * the lobby, out of the room. Either way they can join it again.
 */
export const LeaveRoomDto = z.strictObject({
  type: z.literal('leave-room'),
  traceparent: TraceparentDto.optional(),
});

/** Why a player reports a dilemma; only an offensive one lets them skip it. */
export const ReportReasonDto = z.enum([
  'offensive',
  'confusing',
  'mistranslated',
  'illegal',
  'other',
]);

/** The player reports a dilemma of the game to Moderation, once. */
export const ReportDilemmaDto = z.strictObject({
  type: z.literal('report-dilemma'),
  dilemmaId: z.string().min(1),
  reason: ReportReasonDto,
  comment: z.string().max(280).optional(),
  /** The language the player read it in. */
  language: LanguageDto,
  traceparent: TraceparentDto.optional(),
});

/** Why a player reports the nickname of another. */
export const NicknameReportReasonDto = z.enum(['offensive', 'impersonation', 'illegal', 'other']);

/**
 * The player reports the nickname of another player of the room to Moderation, from the menu of
 * their avatar. Nobody else in the room learns about it.
 */
export const ReportNicknameDto = z.strictObject({
  type: z.literal('report-nickname'),
  playerId: z.string().min(1),
  reason: NicknameReportReasonDto,
  comment: z.string().max(280).optional(),
  traceparent: TraceparentDto.optional(),
});

/** The player skips the dilemma of the round, which they reported as offensive. */
export const SkipDilemmaDto = z.strictObject({
  type: z.literal('skip-dilemma'),
  dilemmaId: z.string().min(1),
  traceparent: TraceparentDto.optional(),
});

/**
 * In the lobby, the player changes their nickname and their avatar at once: nobody may have both
 * the nickname and the avatar of another player.
 */
export const ChangeProfileDto = z.strictObject({
  type: z.literal('change-profile'),
  nickname: NicknameDto,
  face: AvatarFaceDto,
  hair: AvatarHairDto,
  color: PlayerColorDto,
  traceparent: TraceparentDto.optional(),
});

/** The host lets back in someone expelled who asks to come back, as the player they were, or not. */
export const AnswerRequestToComeBackDto = z.strictObject({
  type: z.literal('answer-request-to-come-back'),
  playerId: z.string().min(1),
  letIn: z.boolean(),
  traceparent: TraceparentDto.optional(),
});

/**
 * The host changes some of the settings of the room, before the game starts, or chooses an
 * ambience, which sets up its configuration with its rounds.
 */
export const ChangeSettingsDto = z.strictObject({
  type: z.literal('change-settings'),
  /** Only what changes; at least one part. */
  changes: RoomSettingsDto.partial()
    .extend({ ambience: AmbienceDto.optional() })
    .refine((changes) => Object.keys(changes).length > 0),
  traceparent: TraceparentDto.optional(),
});

/** Any player sets the rounds of the room, whole and in order, before the game starts. */
export const ChangeRoundsDto = z.strictObject({
  type: z.literal('change-rounds'),
  rounds: z.array(RoundSettingsDto).min(1).max(MAXIMUM_ROUNDS),
  traceparent: TraceparentDto.optional(),
});

/**
 * A player, the host too, puts a dilemma of the catalog, or one of their own, in a specific or a
 * new round without one.
 */
export const ChooseRoundDilemmaDto = z.strictObject({
  type: z.literal('choose-round-dilemma'),
  roundId: RoundIdDto,
  dilemmaId: z.string().min(1).max(200),
  traceparent: TraceparentDto.optional(),
});

/** The player who put the dilemma of a round takes it out, or the host empties the round. */
export const ClearRoundDilemmaDto = z.strictObject({
  type: z.literal('clear-round-dilemma'),
  roundId: RoundIdDto,
  traceparent: TraceparentDto.optional(),
});

/** The host expels a player from the lobby. */
export const ExpelPlayerDto = z.strictObject({
  type: z.literal('expel-player'),
  playerId: z.string().min(1),
  traceparent: TraceparentDto.optional(),
});

/** The host starts the game; the server puts it together. */
export const StartGameDto = z.strictObject({
  type: z.literal('start-game'),
  traceparent: TraceparentDto.optional(),
});

/** Every message a player sends to the room server. */
export const ClientMessageDto = z.discriminatedUnion('type', [
  ConnectDto,
  AnswerDilemmaDto,
  ChangeProfileDto,
  AnswerRequestToComeBackDto,
  ChangeSettingsDto,
  ChangeRoundsDto,
  ChooseRoundDilemmaDto,
  ClearRoundDilemmaDto,
  ExpelPlayerDto,
  StartGameDto,
  RevealEarlyDto,
  MoveOnDto,
  GetReadyToMoveOnDto,
  LeaveRoomDto,
  ReportDilemmaDto,
  ReportNicknameDto,
  SkipDilemmaDto,
  ReactDto,
  LikeDilemmaDto,
  UnlikeDilemmaDto,
  StartRematchDto,
  RestartGameDto,
]);

/** The type of every message a player sends, so the server can say which one it rejected. */
export const ClientMessageTypeDto = z.enum([
  'connect',
  'answer-dilemma',
  'change-profile',
  'answer-request-to-come-back',
  'change-settings',
  'change-rounds',
  'choose-round-dilemma',
  'clear-round-dilemma',
  'expel-player',
  'start-game',
  'reveal-early',
  'move-on',
  'ready-to-move-on',
  'leave-room',
  'report-dilemma',
  'report-nickname',
  'skip-dilemma',
  'react',
  'like-dilemma',
  'unlike-dilemma',
  'start-rematch',
  'restart-game',
]);

export type LanguageDto = z.infer<typeof LanguageDto>;
export type CategoryDto = z.infer<typeof CategoryDto>;
export type AvatarFaceDto = z.infer<typeof AvatarFaceDto>;
export type AvatarHairDto = z.infer<typeof AvatarHairDto>;
export type PlayerColorDto = z.infer<typeof PlayerColorDto>;
export type AvatarDto = z.infer<typeof AvatarDto>;
export type RoomSettingsDto = z.infer<typeof RoomSettingsDto>;
export type AmbienceDto = z.infer<typeof AmbienceDto>;
export type AmbienceOrCustomDto = z.infer<typeof AmbienceOrCustomDto>;
export type ContentAgeDto = z.infer<typeof ContentAgeDto>;
export type ContentCompromisingDto = z.infer<typeof ContentCompromisingDto>;
export type RoundContentDto = z.infer<typeof RoundContentDto>;
export type ChangeProfileDto = z.infer<typeof ChangeProfileDto>;
export type AnswerRequestToComeBackDto = z.infer<typeof AnswerRequestToComeBackDto>;
export type ChangeSettingsDto = z.infer<typeof ChangeSettingsDto>;
export type ChangeRoundsDto = z.infer<typeof ChangeRoundsDto>;
export type RoundSettingsDto = z.infer<typeof RoundSettingsDto>;
export type RoundCategoriesDto = z.infer<typeof RoundCategoriesDto>;
export type ChooseRoundDilemmaDto = z.infer<typeof ChooseRoundDilemmaDto>;
export type ClearRoundDilemmaDto = z.infer<typeof ClearRoundDilemmaDto>;
export type ExpelPlayerDto = z.infer<typeof ExpelPlayerDto>;
export type ReportNicknameDto = z.infer<typeof ReportNicknameDto>;
export type NicknameReportReasonDto = z.infer<typeof NicknameReportReasonDto>;
export type StartGameDto = z.infer<typeof StartGameDto>;
export type ConnectDto = z.infer<typeof ConnectDto>;
export type DistributionPredictionDto = z.infer<typeof DistributionPredictionDto>;
export type AnswerDilemmaDto = z.infer<typeof AnswerDilemmaDto>;
export type RevealEarlyDto = z.infer<typeof RevealEarlyDto>;
export type MoveOnDto = z.infer<typeof MoveOnDto>;
export type GetReadyToMoveOnDto = z.infer<typeof GetReadyToMoveOnDto>;
export type LeaveRoomDto = z.infer<typeof LeaveRoomDto>;
export type ReportReasonDto = z.infer<typeof ReportReasonDto>;
export type ReportDilemmaDto = z.infer<typeof ReportDilemmaDto>;
export type SkipDilemmaDto = z.infer<typeof SkipDilemmaDto>;
export type ReactDto = z.infer<typeof ReactDto>;
export type LikeDilemmaDto = z.infer<typeof LikeDilemmaDto>;
export type UnlikeDilemmaDto = z.infer<typeof UnlikeDilemmaDto>;
export type StartRematchDto = z.infer<typeof StartRematchDto>;
export type RestartGameDto = z.infer<typeof RestartGameDto>;
export type ClientMessageDto = z.infer<typeof ClientMessageDto>;
export type ClientMessageTypeDto = z.infer<typeof ClientMessageTypeDto>;
