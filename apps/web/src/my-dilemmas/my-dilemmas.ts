import {
  GAP_MARKER,
  type LanguageDto,
  type MyDilemmasResponseDto,
  type SaveDilemmaResponseDto,
} from '@thelever-app/protocol';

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

/** A dilemma of the player, as «Mis dilemas» lists it. */
export type MyDilemmaSummary = MyDilemmasResponseDto['dilemmas'][number];

/** What saving a dilemma answers when the filter lets it through. */
export type SavedDilemma = Extract<SaveDilemmaResponseDto, { result: 'saved' }>;

/** Whether the dilemma needs the player: rejected by the team, it can no longer be played. */
export function needsChanges(dilemma: Pick<MyDilemmaSummary, 'status'>): boolean {
  return dilemma.status === 'rejected';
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
