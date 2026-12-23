import { InvalidPageError } from './errors/invalid-page.error.ts';

/**
 * Where a dilemma goes in the order of the catalog, the lowest first, compared part by part: its
 * rating or when it was created, both negative so the highest goes first; its number; its id.
 */
export type CatalogPlace = readonly [first: number, number: number, id: string];

/** The `next` of a page that ends at that place. */
export function nextAfterPlace(place: CatalogPlace): string {
  return JSON.stringify(place);
}

/**
 * The place a `next` says; InvalidPageError if it says none. The number may be missing, which counts
 * as 0: the newest do not go by it.
 */
export function placeOf(next: string): CatalogPlace {
  try {
    const place: unknown = JSON.parse(next);
    if (Array.isArray(place) && (place.length === 2 || place.length === 3)) {
      const parts = place as unknown[];
      const [first, number, id] = parts.length === 2 ? [parts[0], 0, parts[1]] : parts;
      if (
        typeof first === 'number' &&
        typeof number === 'number' &&
        typeof id === 'string' &&
        // PostgreSQL keeps no text with it.
        !id.includes('\0')
      ) {
        return [first, number, id];
      }
    }
  } catch {
    // Not a place of the catalog.
  }
  throw new InvalidPageError(next);
}
