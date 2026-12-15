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
  const voted = dilemma.yours?.optionId;
  const textOf = (optionId: string) =>
    dilemma.options.find((option) => option.optionId === optionId)?.text ?? '';
  return {
    design: 'daily',
    eyebrow: [t('daily.card.eyebrow'), shortDayOf(day, language)],
    headline: '',
    subline:
      showVote && world.yours
        ? t('daily.card.thoughtLike', { percentage: percentOf(world.yours.percentage, language) })
        : null,
    sections: [
      {
        kind: 'dilemma',
        label: '',
        text: dilemma.text,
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
