import type { CardDesign } from './card-content.ts';

/**
 * The cards a visit can come from: one of each design, and the one of a dilemma voted alone, which is
 * drawn as the daily one.
 */
export type SharedCard = CardDesign | 'dilemma';

/** Where a card takes whoever opens it, saying it came from a card, and from which. */
export function cardLink(card: SharedCard, origin: string): string {
  return `${origin}/?${new URLSearchParams({ utm_source: 'card', utm_campaign: card }).toString()}`;
}

/**
 * Hands the image to the menu of the phone to share it, as a file, with a text and a link where the
 * browser takes them, or alone; anywhere else, it downloads it. Whether the player then shares it
 * is up to them.
 */
export async function shareImage(
  blob: Blob,
  fileName: string,
  title: string,
  words?: { readonly text: string; readonly url: string },
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], fileName, { type: blob.type });
  const withWords: ShareData = { files: [file], title, ...words };
  const shared = navigator.canShare?.(withWords)
    ? withWords
    : navigator.canShare?.({ files: [file] })
      ? { files: [file], title }
      : undefined;
  if (shared) {
    try {
      await navigator.share(shared);
      return 'shared';
    } catch (error) {
      // Closing the menu of the phone is not an error.
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
      throw error;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
