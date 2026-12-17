import type { LobbyRoundDto } from '@thelever-app/protocol';
import { CATEGORIES, type Category } from './categories.ts';

/** The dilemma in a round, specific or new, if it has one the player sees. */
export function dilemmaOf(
  round: LobbyRoundDto,
): { readonly dilemmaId: string; readonly text: string } | null {
  return round.origin === 'random' ? null : round.dilemma;
}

/** The dilemmas already in the rounds, with the number of the round each one is in. */
export function roundNumbersByDilemma(
  dilemmaIds: readonly (string | null | undefined)[],
): ReadonlyMap<string, number> {
  return new Map(
    dilemmaIds.flatMap((dilemmaId, index) => (dilemmaId ? [[dilemmaId, index + 1] as const] : [])),
  );
}

/**
 * The categories marked, in the order the screen offers them. None marked, or every one, is the
 * same: every category, null.
 */
export function toggledCategory(
  categories: readonly Category[] | null,
  category: Category,
): Category[] | null {
  const before = categories ?? [];
  const marked = before.includes(category)
    ? before.filter((marked) => marked !== category)
    : [...before, category];
  const ordered = CATEGORIES.filter((known) => marked.includes(known));
  return ordered.length === 0 || ordered.length === CATEGORIES.length ? null : ordered;
}
