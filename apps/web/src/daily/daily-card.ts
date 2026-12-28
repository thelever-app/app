import type { DailyDilemmaDto } from '@thelever-app/protocol';
import type { TFunction } from 'i18next';
import { optionColorOf } from '../components/distribution-bars.tsx';
import { percentOf } from '../i18n/format.ts';
import type { CardContent } from '../results/card-content.ts';

/** «12 dic», as the language of the device says a day on the card. */
function shortDayOf(day: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
}

/** What the card of a world result says: a dilemma as it reads, how the world split and the vote. */
export interface WorldCard {
  /** The sign on top: which dilemma it is. */
  readonly eyebrow: readonly string[];
  readonly text: string;
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
  readonly world: {
    readonly answers: number;
    readonly options: readonly { readonly optionId: string; readonly percentage: number }[];
    /** Which share of the world voted like the player, if it is known. */
    readonly likeThePlayer: number | null;
  };
  /** What the player voted, which the card says only if they show it. */
  readonly voted: string | undefined;
}

/**
 * The card of a world result: the dilemma and how the world split; the vote of the player only if
 * they show it.
 */
export function worldCardOf(
  { eyebrow, text, options, world, voted }: WorldCard,
  showVote: boolean,
  t: TFunction,
  language: string,
): CardContent {
  const textOf = (optionId: string) =>
    options.find((option) => option.optionId === optionId)?.text ?? '';
  return {
    design: 'daily',
    eyebrow,
    headline: '',
    subline:
      showVote && world.likeThePlayer !== null
        ? t('daily.card.thoughtLike', { percentage: percentOf(world.likeThePlayer, language) })
        : null,
    sections: [
      {
        kind: 'dilemma',
        label: '',
        text,
        bars: world.options.map(({ optionId, percentage }, index) => ({
          text: textOf(optionId),
          percent: percentage,
          shown: percentOf(percentage, language),
          color: optionColorOf(index, world.options.length),
          ...(showVote && optionId === voted && { mine: true as const }),
        })),
        answers: t('daily.card.answers', { count: world.answers }),
      },
    ],
    invitation: t('daily.card.invitation'),
  };
}

/**
 * The card of the result of the daily dilemma: the dilemma and how the world split, once enough
 * answered; the vote of the player only if they show it.
 */
export function dailyCardOf(
  dilemma: DailyDilemmaDto,
  day: string,
  showVote: boolean,
  t: TFunction,
  language: string,
): CardContent | undefined {
  const world = dilemma.yours?.world;
  if (!world?.shown) return undefined;
  return worldCardOf(
    {
      eyebrow: [t('daily.card.eyebrow'), shortDayOf(day, language)],
      text: dilemma.text,
      options: dilemma.options,
      world: {
        answers: world.answers,
        options: world.options,
        likeThePlayer: world.yours?.percentage ?? null,
      },
      voted: dilemma.yours?.optionId,
    },
    showVote,
    t,
    language,
  );
}
