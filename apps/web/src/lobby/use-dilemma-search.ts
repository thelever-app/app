import type { SearchDilemmasResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import type { RoomApi } from '../room/room-api.ts';
import type { Category } from './categories.ts';

export type FoundDilemma = SearchDilemmasResponseDto['dilemmas'][number];

export interface DilemmaCriteria {
  readonly category?: Category | undefined;
  /** As the player types it: looked for in the text and the tags of each dilemma. */
  readonly text: string;
}

/**
 * What the search shows. While it searches again, the dilemmas it found last stay on screen, so
 * the list does not empty and fill at every key. Once found, `more` asks for the next page, if
 * there is one, and adds it below; `moreFailed` says the last time it could not.
 */
export type DilemmaSearch<T = FoundDilemma> =
  | {
      readonly status: 'searching';
      readonly dilemmas: readonly T[];
    }
  | {
      readonly status: 'found';
      readonly dilemmas: readonly T[];
      /** How many dilemmas match in every page, when the source says it. */
      readonly total: number | undefined;
      readonly more: (() => void) | undefined;
      readonly loadingMore: boolean;
      readonly moreFailed: boolean;
    }
  | { readonly status: 'failed' };

/** What a page of the search asks for: one category or every one, what was typed, which page. */
export interface SearchCriteria {
  readonly category?: Category;
  readonly q?: string;
  readonly after?: string;
}

/** A page of what a search found: its dilemmas and where the next page starts. */
export interface FoundPage<T> {
  readonly dilemmas: readonly T[];
  readonly next?: string | undefined;
  /** How many dilemmas match in every page, if the source counts them. */
  readonly total?: number;
}

/**
 * Where the search looks: the dilemmas that suit a room, those that suit a game to send as it is
 * set up so far, or those of the catalog. A new key searches again.
 */
export interface DilemmaSource<T = FoundDilemma> {
  readonly key: string;
  readonly search: (criteria: SearchCriteria) => Promise<FoundPage<T>>;
}

/** The dilemmas of the catalog that suit the room, as its server decides. */
export function roomDilemmas(api: RoomApi, roomId: string): DilemmaSource {
  return { key: roomId, search: (criteria) => api.searchDilemmas(roomId, criteria) };
}

/** The dilemmas the player created that suit the room, approved for it. */
export function myRoomDilemmas(api: RoomApi, roomId: string): DilemmaSource {
  return {
    key: `${roomId}|mine`,
    search: (criteria) => api.searchDilemmas(roomId, { ...criteria, mine: true }),
  };
}

/** How long the player has to stop typing before the search goes out. */
export const TYPING_PAUSE_MS = 300;

/** What the search answered for a request, page after page. */
type Answer<T> =
  | {
      readonly request: string;
      readonly status: 'found';
      readonly dilemmas: readonly T[];
      readonly total: number | undefined;
      readonly next: string | undefined;
      readonly loadingMore: boolean;
      readonly moreFailed: boolean;
    }
  | { readonly request: string; readonly status: 'failed' };

/**
 * The dilemmas of the catalog that suit the room or the game to send, searched again whenever the
 * criteria change: a category at once, what the player types once they stop typing; twenty at a
 * time, the next ones when the player asks for them. The server decides what suits it and in which
 * order; the screen only shows what it answers.
 */
export function useDilemmaSearch<T extends { readonly dilemmaId: string } = FoundDilemma>(
  source: DilemmaSource<T>,
  { category, text }: DilemmaCriteria,
): DilemmaSearch<T> {
  const typed = text.trim();
  // What the player had typed when they last stopped typing.
  const [settled, setSettled] = useState(typed);
  const request = `${source.key}|${category ?? ''}|${settled}`;
  // Each answer keeps the search it answers: while the last one answers another, it is searching.
  const [answer, setAnswer] = useState<Answer<T>>();

  useEffect(() => {
    if (typed === settled) return;
    const pause = setTimeout(() => setSettled(typed), TYPING_PAUSE_MS);
    return () => clearTimeout(pause);
  }, [typed, settled]);

  useEffect(() => {
    // A slower answer to an older search must not replace the newer one.
    let current = true;
    source.search({ ...(category && { category }), ...(settled && { q: settled }) }).then(
      ({ dilemmas, next, total }) => {
        if (!current) return;
        setAnswer({
          request,
          status: 'found',
          dilemmas,
          total,
          next,
          loadingMore: false,
          moreFailed: false,
        });
      },
      () => {
        if (current) setAnswer({ request, status: 'failed' });
      },
    );
    return () => {
      current = false;
    };
  }, [source, category, settled, request]);

  if (answer?.request !== request) {
    const before = answer?.status === 'found' ? answer.dilemmas : [];
    return { status: 'searching', dilemmas: before };
  }
  if (answer.status === 'failed') return { status: 'failed' };

  const { dilemmas, total, next, loadingMore, moreFailed } = answer;
  const more =
    next === undefined
      ? undefined
      : () => {
          if (loadingMore) return;
          // Only onto the answer it continues: a new search in the meantime drops it.
          const onto = (change: (found: Extract<Answer<T>, { status: 'found' }>) => Answer<T>) =>
            setAnswer((latest) =>
              latest?.request === request && latest.status === 'found' && latest.next === next
                ? change(latest)
                : latest,
            );
          onto((found) => ({ ...found, loadingMore: true, moreFailed: false }));
          source
            .search({
              ...(category && { category }),
              ...(settled && { q: settled }),
              after: next,
            })
            .then(
              (page) =>
                onto((found) => ({
                  ...found,
                  dilemmas: [...found.dilemmas, ...notYetIn(found.dilemmas, page.dilemmas)],
                  next: page.next,
                  loadingMore: false,
                })),
              () => onto((found) => ({ ...found, loadingMore: false, moreFailed: true })),
            );
        };
  return { status: 'found', dilemmas, total, more, loadingMore, moreFailed };
}

/** The dilemmas of a page not shown yet: one that moved down between pages is shown once. */
function notYetIn<T extends { readonly dilemmaId: string }>(
  shown: readonly T[],
  page: readonly T[],
): readonly T[] {
  const ids = new Set(shown.map(({ dilemmaId }) => dilemmaId));
  return page.filter(({ dilemmaId }) => !ids.has(dilemmaId));
}
