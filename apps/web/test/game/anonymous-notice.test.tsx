import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResearchConsentProvider } from '../../src/research/research-consent-context.tsx';
import { RoomContent } from '../../src/screens/room-screen.tsx';
import { aGame } from '../support/game.ts';
import { renderWithProviders, roomThatSent } from '../support/render.tsx';

/** The first dilemma of an anonymous game, which nobody has answered yet. */
const anonymousGame = aGame({
  players: aGame().players.map((player) => ({ ...player, answered: null })),
});

describe('the notice of an anonymous room', () => {
  it('should let the player leave the game from its menu before starting', async () => {
    // Arrange
    const send = vi.fn();
    const { t } = await renderWithProviders(<RoomContent />, {
      connection: roomThatSent(anonymousGame, send),
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
    fireEvent.click(screen.getByRole('button', { name: t('gameMenu.leave') }));

    // Assert
    expect(screen.getByRole('heading', { name: t('anonymousNotice.title') })).toBeDefined();
    expect(send).toHaveBeenCalledWith({ type: 'leave-room' });
  });

  it('should tell who has not given the research consent that their votes are only used to play', async () => {
    // Arrange / Act
    const { t } = await renderWithProviders(<RoomContent />, {
      connection: roomThatSent(anonymousGame, vi.fn()),
    });

    // Assert
    expect(document.querySelector('[data-point="deleted"]')?.textContent).toContain(
      t('anonymousNotice.deleted.title'),
    );
    expect(document.querySelector('[data-point="research"]')).toBeNull();
  });

  it('should tell who has given the research consent that their votes count for research', async () => {
    // Arrange / Act
    const { t } = await renderWithProviders(
      <ResearchConsentProvider
        research={{
          given: ['research'],
          answered: true,
          reminderDue: false,
          current: { research: 1, 'commercial-licence': 1 },
        }}
        onChanged={vi.fn()}
      >
        <RoomContent />
      </ResearchConsentProvider>,
      { connection: roomThatSent(anonymousGame, vi.fn()) },
    );

    // Assert
    const told = document.querySelector('[data-point="research"]')?.textContent;
    expect(told).toContain(t('anonymousNotice.research.title'));
    expect(told).toContain(t('anonymousNotice.research.text'));
    expect(document.querySelector('[data-point="deleted"]')).toBeNull();
  });
});
