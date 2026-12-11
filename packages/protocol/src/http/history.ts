import { z } from 'zod';
import { AvatarDto, MAXIMUM_ROUNDS, NicknameDto } from '../client-messages.ts';

/** The most entries a device uploads in one call: it uploads its history in parts of this size. */
export const MAXIMUM_HISTORY_UPLOAD = 20;

/** The most players a room has, so the most a ranking of the history has. */
const MAXIMUM_RANKED_PLAYERS = 50;

/** The most players a device asks about at once, when it opens its history. */
export const MAXIMUM_PLAYERS_ASKED = 1000;

const IdDto = z.string().min(1).max(200);

/**
 * A game of the history, whole: what it showed the player when it ended, since the room is deleted
 * a day after it closes. A nickname is null once whoever was behind it deleted their data. Of each
 * dilemma, the own vote and, only in a nominal room, how many voted each option; never the vote of
 * another player.
 */
export const HistoryEntryDto = z.strictObject({
  gameId: IdDto,
  /** When its last round started. */
  playedAt: z.iso.datetime(),
  variant: z.enum(['nominal', 'anonymous']),
  playerCount: z.number().int().positive().max(MAXIMUM_RANKED_PLAYERS),
  /** The player in the room: their row of the ranking. */
  playerId: IdDto,
  position: z.number().int().positive(),
  ranking: z
    .array(
      z.strictObject({
        playerId: IdDto,
        nickname: NicknameDto.nullable(),
        avatar: AvatarDto,
        position: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(MAXIMUM_RANKED_PLAYERS),
  dilemmas: z
    .array(
      z.strictObject({
        dilemmaId: IdDto,
        version: z.number().int().nonnegative(),
        text: z.string().min(1).max(2000),
        options: z
          .array(z.strictObject({ optionId: IdDto, text: z.string().min(1).max(500) }))
          .min(1)
          .max(4),
        vote: IdDto.nullable(),
        split: z
          .array(z.strictObject({ optionId: IdDto, count: z.number().int().nonnegative() }))
          .max(4)
          .nullable(),
      }),
    )
    .min(1)
    .max(MAXIMUM_ROUNDS),
});

/** POST /history: the entries a device kept, which the account it signed in to keeps too. */
export const HistoryUploadRequestDto = z.strictObject({
  entries: z.array(HistoryEntryDto).max(MAXIMUM_HISTORY_UPLOAD),
});

/** GET /history: the history of the account, the latest game first. */
export const HistoryResponseDto = z.strictObject({
  entries: z.array(HistoryEntryDto),
});

/** POST /history/forgotten-players: the players of the history a device keeps. */
export const ForgottenPlayersRequestDto = z.strictObject({
  playerIds: z.array(IdDto).max(MAXIMUM_PLAYERS_ASKED),
});

/** Those of them whose data were deleted, which the history shows as «Jugador». */
export const ForgottenPlayersResponseDto = z.strictObject({
  forgotten: z.array(IdDto),
});

export type HistoryEntryDto = z.infer<typeof HistoryEntryDto>;
export type HistoryUploadRequestDto = z.infer<typeof HistoryUploadRequestDto>;
export type HistoryResponseDto = z.infer<typeof HistoryResponseDto>;
export type ForgottenPlayersRequestDto = z.infer<typeof ForgottenPlayersRequestDto>;
export type ForgottenPlayersResponseDto = z.infer<typeof ForgottenPlayersResponseDto>;
