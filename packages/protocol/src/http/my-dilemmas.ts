import { z } from 'zod';
import { CategoryDto, LanguageDto } from '../client-messages.ts';

/** The longest question of a dilemma a player writes. */
export const MAXIMUM_QUESTION_LENGTH = 300;
/** The longest option of a dilemma a player writes. */
export const MAXIMUM_OPTION_LENGTH = 120;

const QuestionDto = z.string().trim().min(1).max(MAXIMUM_QUESTION_LENGTH);
const OptionTextDto = z.string().trim().min(1).max(MAXIMUM_OPTION_LENGTH);

const MinimumAgeDto = z.union([z.literal(16), z.literal(18)]);

/** How the app classified a dilemma of a player, which they do not choose. */
export const DilemmaClassificationDto = z.strictObject({
  category: CategoryDto,
  tags: z.array(z.string().min(1)).max(5),
  language: LanguageDto,
  minimumAge: MinimumAgeDto,
  compromising: z.boolean(),
  scale: z.enum(['everyday', 'medium', 'extreme']),
  type: z.enum(['standard', 'game-theory', 'would-you-rather']),
  fixedOrder: z.boolean(),
});

/** Why the automatic filter did not approve a dilemma: the rule, the facts and the section. */
export const FilterReasonDto = z.strictObject({
  rule: z.enum([
    'offensive-content',
    'prohibited-content',
    'aimed-at-someone-in-the-group',
    'identifiable-real-person',
    'other',
  ]),
  facts: z.string(),
  termsSection: z.string().min(1),
  /** With identifiable-real-person, the words that name the person, as the player wrote them. */
  named: z.string().min(1).optional(),
});

/**
 * POST /my-dilemmas/preview: the automatic filter reviews and classifies what the player wrote,
 * before saving it. `language` is that of the app, which the reasons are written in.
 */
export const PreviewDilemmaRequestDto = z.strictObject({
  text: QuestionDto,
  options: z.array(OptionTextDto).min(2).max(4),
  language: LanguageDto,
});

export const PreviewDilemmaResponseDto = z.strictObject({
  verdict: z.enum(['approved', 'doubtful', 'rejected']),
  reasons: z.array(FilterReasonDto),
  classification: DilemmaClassificationDto,
  /** The text and the options with their spelling corrected, which the preview shows; null if nothing changes. */
  corrected: z.strictObject({ text: z.string(), options: z.array(z.string()) }).nullable(),
  /** For adults only, and the player is under 18: it cannot be saved. */
  adultsOnlyForAMinor: z.boolean(),
});

/**
 * POST /my-dilemmas creates a private dilemma, PUT /my-dilemmas/:dilemmaId changes one: an option
 * with an id is one it keeps, one without an id is new.
 */
export const SaveDilemmaRequestDto = z.strictObject({
  text: QuestionDto,
  options: z
    .array(z.strictObject({ id: z.string().min(1).optional(), text: OptionTextDto }))
    .min(2)
    .max(4),
  language: LanguageDto,
});

/** Saved, approved or in review; or rejected by the filter, with its reasons, and not saved. */
export const SaveDilemmaResponseDto = z.discriminatedUnion('result', [
  z.strictObject({
    result: z.literal('saved'),
    dilemmaId: z.string().min(1),
    changed: z.boolean(),
    status: z.enum(['approved', 'in-review']),
    changesInReview: z.boolean(),
  }),
  z.strictObject({ result: z.literal('rejected'), reasons: z.array(FilterReasonDto) }),
]);

/** How a player sees each of their dilemmas: a public one, where it is in the catalog. */
export const MyDilemmaStatusDto = z.enum([
  'rejected',
  'in-review',
  'private',
  'in-exploration',
  'in-catalog',
  'out-of-exploration',
  'hidden-by-reports',
  'withdrawn',
]);

const VisibilityDto = z.enum(['private', 'public']);

const TopReactionsDto = z.array(
  z.strictObject({ reaction: z.string().min(1), count: z.number().int().min(1) }),
);

/** GET /my-dilemmas: the dilemmas of the player, those that need them first. */
export const MyDilemmasResponseDto = z.strictObject({
  dilemmas: z.array(
    z.strictObject({
      dilemmaId: z.string().min(1),
      visibility: VisibilityDto,
      language: LanguageDto,
      text: z.string().min(1),
      status: MyDilemmaStatusDto,
      changesInReview: z.boolean(),
      category: CategoryDto,
      tags: z.array(z.string().min(1)),
      minimumAge: MinimumAgeDto,
      compromising: z.boolean(),
      hasGap: z.boolean(),
      /** Of a public one, in every language; none of a private one. */
      figures: z
        .strictObject({ games: z.number().int().min(0), likes: z.number().int().min(0) })
        .nullable(),
    }),
  ),
});

const MyDilemmaVersionDto = DilemmaClassificationDto.omit({ language: true }).extend({
  version: z.number().int().min(1),
  text: z.string().min(1),
  options: z.array(z.strictObject({ id: z.string().min(1), text: z.string().min(1) })),
});

/** GET /my-dilemmas/:dilemmaId?language=…: a dilemma of the player, its status and how it is doing. */
export const MyDilemmaQueryDto = z.strictObject({ language: LanguageDto });

export const MyDilemmaResponseDto = MyDilemmaVersionDto.extend({
  dilemmaId: z.string().min(1),
  visibility: VisibilityDto,
  language: LanguageDto,
  status: MyDilemmaStatusDto,
  changesInReview: MyDilemmaVersionDto.nullable(),
  /** Only when the curation team rejected it: a person decided. */
  rejection: z
    .strictObject({ facts: z.string(), rule: z.string().min(1), decidedAt: z.string() })
    .nullable(),
  statistics: z.strictObject({
    games: z.number().int().min(0),
    answers: z.number().int().min(0),
    topReactions: TopReactionsDto,
    /** Of the current version; none below 20 answers or when almost everyone chose the same. */
    voteSplit: z
      .strictObject({
        answers: z.number().int().min(20),
        percentages: z.array(z.number().int().min(0).max(100)),
      })
      .nullable(),
    /** Of a public one, the original first; none of a private one. */
    byLanguage: z.array(
      z.strictObject({
        language: LanguageDto,
        games: z.number().int().min(0),
        answers: z.number().int().min(0),
        likes: z.number().int().min(0),
        topReactions: TopReactionsDto,
      }),
    ),
  }),
});

export type DilemmaClassificationDto = z.infer<typeof DilemmaClassificationDto>;
export type FilterReasonDto = z.infer<typeof FilterReasonDto>;
export type PreviewDilemmaRequestDto = z.infer<typeof PreviewDilemmaRequestDto>;
export type PreviewDilemmaResponseDto = z.infer<typeof PreviewDilemmaResponseDto>;
export type SaveDilemmaRequestDto = z.infer<typeof SaveDilemmaRequestDto>;
export type SaveDilemmaResponseDto = z.infer<typeof SaveDilemmaResponseDto>;
export type MyDilemmaStatusDto = z.infer<typeof MyDilemmaStatusDto>;
export type MyDilemmasResponseDto = z.infer<typeof MyDilemmasResponseDto>;
export type MyDilemmaQueryDto = z.infer<typeof MyDilemmaQueryDto>;
export type MyDilemmaResponseDto = z.infer<typeof MyDilemmaResponseDto>;
