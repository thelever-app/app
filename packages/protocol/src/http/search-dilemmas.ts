import { z } from 'zod';
import { CategoryDto, LanguageDto } from '../client-messages.ts';

/**
 * GET /rooms/:roomId/dilemmas?category=…&q=…&after=…: the dilemmas of the catalog that suit the
 * room, twenty at a time, to pick or add one; with a text, looked for in the text and the tags, the
 * best matches first. `after` is the `next` of the page before. Only a player of the room may ask.
 */
const SearchQueryDto = z.strictObject({
  category: CategoryDto.optional(),
  q: z.string().min(1).max(100).optional(),
  after: z.string().min(1).max(500).optional(),
});

/** With `mine=true`, the private dilemmas of whoever asks instead of the catalog. */
export const SearchDilemmasQueryDto = SearchQueryDto.extend({
  mine: z.enum(['true', 'false']).optional(),
});

/**
 * GET /dilemmas-to-send?language=…&adultsOnly=…&compromising=…&category=…&q=…&after=…: the same
 * search for a sent game, which has no room yet: from what the sender set.
 */
export const SearchDilemmasToSendQueryDto = SearchQueryDto.extend({
  language: LanguageDto,
  adultsOnly: z.enum(['true', 'false']),
  compromising: z.enum(['true', 'false']),
});

export const SearchDilemmasResponseDto = z.strictObject({
  dilemmas: z.array(
    z.strictObject({
      dilemmaId: z.string().min(1),
      text: z.string().min(1),
      minimumAge: z.union([z.literal(16), z.literal(18)]),
      /** Only found in a room that includes compromising dilemmas, which the picker marks. */
      compromising: z.boolean(),
      category: CategoryDto,
      tags: z.array(z.string().min(1)),
      optionCount: z.number().int().min(2).max(4),
    }),
  ),
  /** Where the next page starts; none when this one is the last. */
  next: z.string().min(1).optional(),
});

export type SearchDilemmasQueryDto = z.infer<typeof SearchDilemmasQueryDto>;
export type SearchDilemmasResponseDto = z.infer<typeof SearchDilemmasResponseDto>;
export type SearchDilemmasToSendQueryDto = z.infer<typeof SearchDilemmasToSendQueryDto>;
