import type { TFunction } from 'i18next';

function sameDay(one: Date, other: Date): boolean {
  return (
    one.getFullYear() === other.getFullYear() &&
    one.getMonth() === other.getMonth() &&
    one.getDate() === other.getDate()
  );
}

/** When a game of the history was played: «Hoy, 21:40», «Ayer, 22:15», «12 oct», «12 oct 2025». */
export function playedOn(playedAt: string, now: Date, language: string, t: TFunction): string {
  const date = new Date(playedAt);
  const time = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit' }).format(
    date,
  );
  if (sameDay(date, now)) return t('history.today', { time });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return t('history.yesterday', { time });
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  }).format(date);
}
