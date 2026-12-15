import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from '../../src/i18n/i18n.ts';
import type { CardContent } from '../../src/results/card-content.ts';
import { drawCard } from '../../src/results/draw-card.ts';
import { ShareCardSheet } from '../../src/results/share-card-sheet.tsx';

vi.mock('../../src/results/draw-card.ts', async (original) => ({
  ...(await original<typeof import('../../src/results/draw-card.ts')>()),
  drawCard: vi.fn(() => new Promise<void>(() => {})),
}));

/** A card that says `headline`, with nothing else on it. */
function cardSaying(headline: string): CardContent {
  return {
    design: 'group',
    eyebrow: ['Nuestra partida'],
    headline,
    subline: null,
    sections: [],
    invitation: 'Juega con tu grupo',
  };
}

describe('ShareCardSheet', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should leave unpainted a card the player no longer wants, as when they hide their vote while it draws', async () => {
    // Arrange
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as CanvasRenderingContext2D,
    );
    const i18n = await createI18n('es');
    const sheetWith = (content: CardContent) => (
      <I18nextProvider i18n={i18n}>
        <ShareCardSheet
          open
          onOpenChange={() => {}}
          title="Compartir"
          content={content}
          fileName="card.png"
        />
      </I18nextProvider>
    );
    const { rerender } = render(sheetWith(cardSaying('Con mi voto')));
    await screen.findByTestId('share-card');

    // Act
    rerender(sheetWith(cardSaying('Sin mi voto')));

    // Assert
    const calls = vi.mocked(drawCard).mock.calls;
    const [withVote, withoutVote] = [calls.at(-2), calls.at(-1)];
    expect(withVote?.[1].headline).toBe('Con mi voto');
    expect(withVote?.[3]?.()).toBe(false);
    expect(withoutVote?.[1].headline).toBe('Sin mi voto');
    expect(withoutVote?.[3]?.()).toBe(true);
  });
});
