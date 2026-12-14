import type { LanguageDto } from '@thelever-app/protocol';

/** The words of a notice of the daily reminder, in one language; `{league}` is its name. */
export interface NoticeTexts {
  /** The title of the notice of a player no league waits for. */
  readonly title: string;
  /** The title of the notice of a player a league waits for. */
  readonly leagueWaiting: string;
}

/** The language of the notice when the device has one the app does not: the one of the app. */
const DEFAULT_LANGUAGE: LanguageDto = 'es';

const NOTICE_TEXTS: Readonly<Record<LanguageDto, NoticeTexts>> = {
  es: { title: 'Dilema del día', leagueWaiting: '{league} te espera' },
  en: { title: 'Daily dilemma', leagueWaiting: '{league} is waiting for you' },
  fr: { title: 'Dilemme du jour', leagueWaiting: '{league} t’attend' },
  de: { title: 'Dilemma des Tages', leagueWaiting: '{league} wartet auf dich' },
  it: { title: 'Dilemma del giorno', leagueWaiting: '{league} ti aspetta' },
  pt: { title: 'Dilema do dia', leagueWaiting: '{league} está à tua espera' },
  ca: { title: 'Dilema del dia', leagueWaiting: '{league} t’espera' },
};

/** The texts in that language, or in the one of the app if it has none in it. */
export function noticeTextsIn(language: string): NoticeTexts {
  const base = language.split('-')[0] as LanguageDto;
  return NOTICE_TEXTS[base] ?? NOTICE_TEXTS[DEFAULT_LANGUAGE];
}
