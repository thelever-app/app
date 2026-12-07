import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NewRoomScreen } from '../../src/screens/new-room-screen.tsx';
import { renderAtRoute } from '../support/routing.tsx';

describe('NewRoomScreen', () => {
  it('should create a room under «Nueva partida»', async () => {
    // Act
    const { t } = await renderAtRoute(<NewRoomScreen />, { at: '/app/new' });

    // Assert
    expect(screen.getByRole('heading', { name: t('createRoom.title') })).toBeDefined();
    const button = screen.getByRole('button', { name: t('createRoom.missing.nickname') });
    expect(button.closest('form')).not.toBeNull();
  });

  it('should take the player to the screen of the code', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<NewRoomScreen />, { at: '/app/new' });

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('createRoom.joinLink') }));

    // Assert
    expect(location()).toBe('/join');
  });

  it('should go back to the home', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<NewRoomScreen />, { at: '/app/new' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.back') }));

    // Assert
    expect(location()).toBe('/app');
  });
});
