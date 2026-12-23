import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { useRoomApi } from '../room/room-api-context.tsx';

/** The entries of the history that have shown the catalog since the app opened. */
const shownAt = new Set<string>();

/**
 * Tells the room server that the player opened the catalog, which the product analytics counts:
 * once each time they come to it, and not when they go back to it from one of its dilemmas. Whoever
 * reloads the app on a dilemma and then goes back counts again: this is kept in memory only.
 */
export function useCatalogOpened(): void {
  const api = useRoomApi();
  const { key } = useLocation();
  const navigation = useNavigationType();
  const told = useRef(false);
  useEffect(() => {
    const cameBack = navigation === 'POP' && shownAt.has(key);
    // Also the entries that take the place of this one while the catalog is open.
    shownAt.add(key);
    if (told.current) return;
    told.current = true;
    if (!cameBack) api.catalogOpened().catch(() => undefined);
  }, [api, key, navigation]);
}
