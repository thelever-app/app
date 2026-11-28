import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
});
