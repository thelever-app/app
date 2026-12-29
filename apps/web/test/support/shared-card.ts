import { vi } from 'vitest';

/**
 * A phone that draws the card at once and hands it to its share menu: what it was handed. The test
 * mocks `drawCard`, which paints on a canvas this page does not have, and restores the mocks after.
 */
export function phoneThatSharesCards() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    {} as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(new Blob(['card'], { type: 'image/png' })),
  );
  const share = vi.fn<(shared: ShareData) => Promise<void>>(() => Promise.resolve());
  vi.stubGlobal('navigator', { ...navigator, canShare: () => true, share });
  return share;
}
