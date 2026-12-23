import {
  GAP_MARKER,
  type LanguageDto,
  type MyDilemmasResponseDto,
  type SaveDilemmaResponseDto,
} from '@thelever-app/protocol';
import { RoomApiError } from '../room/room-api.ts';

/** «Mis dilemas»: the dilemmas the player created, each of them, a new one and editing one. */
export const MY_DILEMMAS_PATH = '/my-dilemmas';

export const NEW_DILEMMA_PATH = `${MY_DILEMMAS_PATH}/new`;

export function myDilemmaPath(dilemmaId: string): string {
  return `${MY_DILEMMAS_PATH}/${encodeURIComponent(dilemmaId)}`;
}

/** The new room whose first round is that dilemma of the player. */
export function myDilemmaRoomPath(dilemmaId: string): string {
  return `${myDilemmaPath(dilemmaId)}/new`;
}

export function editDilemmaPath(dilemmaId: string): string {
  return `${myDilemmaPath(dilemmaId)}/edit`;
}

/** The languages the app translated a dilemma of the player into. */
export function translationsPath(dilemmaId: string): string {
  return `${myDilemmaPath(dilemmaId)}/translations`;
}

/** One of those translations, for the player to review. */
export function translationPath(dilemmaId: string, language: string): string {
  return `${translationsPath(dilemmaId)}/${encodeURIComponent(language)}`;
}

/** A dilemma of the player, as «Mis dilemas» lists it. */
export type MyDilemmaSummary = MyDilemmasResponseDto['dilemmas'][number];

/** What saving a dilemma answers when the filter lets it through. */
export type SavedDilemma = Extract<SaveDilemmaResponseDto, { result: 'saved' }>;

/** Why the curation team blocked the player from creating dilemmas. */
export type CreatorBlock = NonNullable<MyDilemmasResponseDto['blocked']>;

/**
 * Why the room server did not review or save something of a dilemma: the daily limit of the player,
 * the automatic filter unavailable, or anything else.
 */
export type Failure = 'daily-limit' | 'unavailable' | 'failed';

export function failureOf(error: unknown): Failure {
  if (!(error instanceof RoomApiError)) return 'failed';
  if (error.code === 'daily-limit') return 'daily-limit';
  if (error.code === 'review-unavailable') return 'unavailable';
  return 'failed';
}

/** Whether the room server refused it because the curation team blocked the player. */
export function isCreatorBlocked(error: unknown): boolean {
  return error instanceof RoomApiError && error.code === 'creator-blocked';
}

/** Whether the dilemma needs the player: the team rejected it, or did not publish it. */
export function needsChanges(dilemma: Pick<MyDilemmaSummary, 'status'>): boolean {
  return dilemma.status === 'rejected' || dilemma.status === 'publication-rejected';
}

/**
 * The text as the player edits it: the gap «alguien del grupo» between braces, so it reads as
 * what it is and can be typed or removed like any other word.
 */
export function editable(text: string, someone: string): string {
  return text.replaceAll(GAP_MARKER, gapToken(someone));
}

/** The text as the room server takes it, with each gap the player wrote back to its marker. */
export function stored(text: string, someone: string): string {
  return text.replaceAll(gapToken(someone), GAP_MARKER);
}

/** The gap as it shows in what the player edits. */
export function gapToken(someone: string): string {
  return `{${someone}}`;
}

/** «español», «English»: the name of a language in the language the player reads. */
export function languageName(language: LanguageDto, reader: string): string {
  try {
    return new Intl.DisplayNames([reader], { type: 'language' }).of(language) ?? language;
  } catch {
    return language;
  }
}

/** The first letter in capitals, as a name opens a line. */
export function capitalized(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}
