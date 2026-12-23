import type { RoundContentDto, SearchCatalogRequestDto } from '@thelever-app/protocol';
import type { Tone } from '../lobby/ambiences.ts';
import { CATEGORIES, type Category } from '../lobby/categories.ts';

/** What the player narrows the catalog to; a dilemma has to match every one. */
export interface CatalogFilters {
  readonly tone: 'any' | Tone;
  readonly compromising: RoundContentDto['compromising'];
  /** Only the dilemmas this device does not know its player played. */
  readonly unplayed: boolean;
  /** Any of them; every category without one. */
  readonly categories: readonly Category[];
}

export const NO_FILTERS: CatalogFilters = {
  tone: 'any',
  compromising: 'any',
  unplayed: false,
  categories: [],
};

/** One of the filters the player set, and what is left without it. */
export type AppliedFilter = { readonly without: CatalogFilters } & (
  | { readonly kind: 'tone'; readonly tone: Tone }
  | { readonly kind: 'compromising'; readonly compromising: 'no' | 'yes' }
  | { readonly kind: 'unplayed' }
  | { readonly kind: 'category'; readonly category: Category }
);

/** The filters set, in the order the sheet offers them; each category is one. */
export function appliedFilters(filters: CatalogFilters): readonly AppliedFilter[] {
  const { tone, compromising, unplayed, categories } = filters;
  const applied: AppliedFilter[] = [];
  if (tone !== 'any') applied.push({ kind: 'tone', tone, without: { ...filters, tone: 'any' } });
  if (compromising !== 'any') {
    applied.push({
      kind: 'compromising',
      compromising,
      without: { ...filters, compromising: 'any' },
    });
  }
  if (unplayed) applied.push({ kind: 'unplayed', without: { ...filters, unplayed: false } });
  for (const category of categories) {
    applied.push({ kind: 'category', category, without: withCategory(filters, category, false) });
  }
  return applied;
}

/** The filters with that category or without it, in the order the screens offer the categories. */
export function withCategory(
  filters: CatalogFilters,
  category: Category,
  chosen: boolean,
): CatalogFilters {
  return {
    ...filters,
    categories: CATEGORIES.filter((id) =>
      id === category ? chosen : filters.categories.includes(id),
    ),
  };
}

const AGE_OF_TONE: Readonly<Record<CatalogFilters['tone'], RoundContentDto['age']>> = {
  any: 'any',
  classic: 'from-16',
  spicy: 'adults-only',
};

/** The filters as the room server takes them: only those set, and what was played only to leave it out. */
export function filtersToSearch(
  { tone, compromising, unplayed, categories }: CatalogFilters,
  played: () => string[],
): Pick<SearchCatalogRequestDto, 'categories' | 'content' | 'playedDilemmaIds'> {
  const anyContent = tone === 'any' && compromising === 'any';
  return {
    ...(categories.length > 0 && { categories: [...categories] }),
    ...(!anyContent && { content: { age: AGE_OF_TONE[tone], compromising } }),
    ...(unplayed && { playedDilemmaIds: played() }),
  };
}
