import { z } from 'zod';
import {
  CategoryDto,
  LanguageDto,
  PlayedDilemmaIdsDto,
  ReportReasonDto,
  RoundContentDto,
} from '../client-messages.ts';

const MinimumAgeDto = z.union([z.literal(16), z.literal(18)]);

/** Where the player liked a dilemma: in the reveal of a game, or from the catalog. */
const LikedDto = z.enum(['game', 'catalog']).nullable();

/**
 * GET /catalog?language=…&order=…&q=…&categories=…&after=…: the public dilemmas in a language, the
 * best rated first or the newest first, twenty at a time; with a text, looked for in the text and
 * the tags; with categories, separated by commas, any of them. `after` is the `next` of the page
 * before.
 */
export const ExploreCatalogQueryDto = z.strictObject({
  language: LanguageDto,
  order: z.enum(['best', 'newest']).optional(),
  q: z.string().min(1).max(100).optional(),
  categories: z
    .string()
    .min(1)
    .transform((text) => text.split(','))
    .pipe(z.array(CategoryDto).min(1))
    .optional(),
  after: z.string().min(1).max(500).optional(),
});

/**
 * POST /catalog/search: the dilemmas of the catalog a player explores, with their filters in the
 * body, because the dilemmas they played are theirs and do not go in an address. `content` is their
 * minimum age and whether they are compromising, any without it; those of `playedDilemmaIds` are
 * left out in every language, and nothing keeps them. It answers as GET /catalog does.
 */
export const SearchCatalogRequestDto = z.strictObject({
  language: LanguageDto,
  order: z.enum(['best', 'newest']),
  q: z.string().min(1).max(100).optional(),
  categories: z.array(CategoryDto).min(1).max(CategoryDto.options.length).optional(),
  content: RoundContentDto.optional(),
  playedDilemmaIds: PlayedDilemmaIdsDto.optional(),
  after: z.string().min(1).max(500).optional(),
});

/** What GET /catalog and POST /catalog/search answer. */
export const ExploreCatalogResponseDto = z.strictObject({
  dilemmas: z.array(
    z.strictObject({
      dilemmaId: z.string().min(1),
      /** The dilemma it translates, or itself: what the page of an own one carries. */
      originalId: z.string().min(1),
      /** What the link to its detail carries. */
      publicId: z.string().min(1),
      text: z.string().min(1),
      category: CategoryDto,
      tags: z.array(z.string().min(1)),
      minimumAge: MinimumAgeDto,
      compromising: z.boolean(),
      hasGap: z.boolean(),
      optionCount: z.number().int().min(2).max(4),
      /** Created by whoever asks: marked, and not liked. */
      own: z.boolean(),
      liked: LikedDto,
    }),
  ),
  /** How many dilemmas match, in every page, and of how many categories. */
  total: z.number().int().min(0),
  categories: z.number().int().min(0),
  /** Where the next page starts; none when this one is the last. */
  next: z.string().min(1).optional(),
});

/**
 * GET /catalog/:publicId: a public dilemma as its detail shows it, with how it is doing in all its
 * languages, but never how people voted it nor who created it.
 */
export const CatalogDilemmaResponseDto = z.strictObject({
  dilemmaId: z.string().min(1),
  publicId: z.string().min(1),
  language: LanguageDto,
  name: z.string().min(1).optional(),
  text: z.string().min(1),
  options: z
    .array(z.strictObject({ optionId: z.string().min(1), text: z.string().min(1) }))
    .min(2)
    .max(4),
  category: CategoryDto,
  tags: z.array(z.string().min(1)),
  minimumAge: MinimumAgeDto,
  compromising: z.boolean(),
  /** With the gap "someone in the group": not voted alone. */
  hasGap: z.boolean(),
  /** In the general catalog, or in exploration. */
  status: z.enum(['in-catalog', 'in-exploration']),
  own: z.boolean(),
  /** Of the curation team, or of the community: never who in it. */
  byTheCurationTeam: z.boolean(),
  liked: LikedDto,
  statistics: z.strictObject({
    games: z.number().int().min(0),
    answers: z.number().int().min(0),
    likes: z.number().int().min(0),
    topReactions: z.array(
      z.strictObject({ reaction: z.string().min(1), count: z.number().int().min(1) }),
    ),
  }),
});

/** PUT /catalog/:dilemmaId/like: the player likes a public dilemma from the catalog, or takes it back. */
export const LikeFromCatalogRequestDto = z.strictObject({ liked: z.boolean() });

/** POST /catalog/:dilemmaId/reports: the player reports a public dilemma from its detail. */
export const ReportFromCatalogRequestDto = z.strictObject({
  reason: ReportReasonDto,
  comment: z.string().max(280).optional(),
  /** The language the player read it in. */
  language: LanguageDto,
});

export type ExploreCatalogQueryDto = z.infer<typeof ExploreCatalogQueryDto>;
export type SearchCatalogRequestDto = z.infer<typeof SearchCatalogRequestDto>;
export type ExploreCatalogResponseDto = z.infer<typeof ExploreCatalogResponseDto>;
export type CatalogDilemmaResponseDto = z.infer<typeof CatalogDilemmaResponseDto>;
export type LikeFromCatalogRequestDto = z.infer<typeof LikeFromCatalogRequestDto>;
export type ReportFromCatalogRequestDto = z.infer<typeof ReportFromCatalogRequestDto>;
