import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { type CatalogFilters, NO_FILTERS } from './catalog-filters.ts';

/** The order of the catalog: the best rated first, or the most recent first. */
export type CatalogOrder = 'best' | 'newest';

/** What the player is looking at in the catalog. */
export interface CatalogView {
  readonly order: CatalogOrder;
  /** As the player types it. */
  readonly text: string;
  readonly filters: CatalogFilters;
}

/** What the entry of the history keeps of the catalog. */
interface CatalogState {
  readonly catalog?: CatalogView;
}

const WHOLE_CATALOG: CatalogView = { order: 'best', text: '', filters: NO_FILTERS };

/**
 * The search of the player, its order and its filters, kept in the entry of the history: coming
 * back from a dilemma finds them as they were, and entering from the home starts anew. Whoever is
 * under 18 keeps no tone of someone who used the device before.
 */
export function useCatalogView(): readonly [CatalogView, (change: Partial<CatalogView>) => void] {
  const kept = useLocation().state as CatalogState | null;
  const navigate = useNavigate();
  const underEighteen = useUnderEighteen();
  const [view, setView] = useState<CatalogView>(() => {
    const start = kept?.catalog ?? WHOLE_CATALOG;
    return underEighteen ? { ...start, filters: { ...start.filters, tone: 'any' } } : start;
  });
  const change = (changed: Partial<CatalogView>) => {
    const next = { ...view, ...changed };
    setView(next);
    void navigate('.', { replace: true, state: { catalog: next } satisfies CatalogState });
  };
  return [view, change];
}
