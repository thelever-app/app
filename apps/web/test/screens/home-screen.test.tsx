import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { HomeScreen } from '../../src/screens/home-screen.tsx';
import { renderAtRoute } from '../support/routing.tsx';

describe('HomeScreen', () => {
  it('should create a room as a step of the start, and come back from it', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.playLive') }));
    const creating = screen.getByRole('heading', { name: t('createRoom.title') });
    fireEvent.click(screen.getByRole('button', { name: t('home.back') }));

    // Assert
    expect(creating).toBeDefined();
    expect(screen.getByRole('heading', { name: t('home.title') })).toBeDefined();
    expect(location()).toBe('/');
  });

  it('should take the player to the screen of the code from the step to create a room', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);
    fireEvent.click(screen.getByRole('button', { name: t('home.playLive') }));

    // Act
    fireEvent.click(screen.getByRole('link', { name: /Únete con el código/ }));

    // Assert
    expect(location()).toBe('/join');
  });

  it('should take the player to send a game to the group', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.sendToGroup') }));

    // Assert
    expect(location()).toBe('/send');
  });

  it('should offer the two ways to play together, under «¿Jugamos?»', async () => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />);

    // Assert
    const ways = screen.getByRole('group', { name: t('home.waysToPlay') });
    expect(
      [...ways.querySelectorAll('button')].map((button) => button.getAttribute('aria-describedby')),
    ).toHaveLength(2);
  });

  it('should show one notice at most: the support card, where the app cannot be installed', async () => {
    // Act
    const { t } = await renderAtRoute(
      <UnderEighteenProvider underEighteen={false}>
        <HomeScreen />
      </UnderEighteenProvider>,
    );

    // Assert
    expect(screen.getAllByRole('complementary')).toHaveLength(1);
    expect(screen.getByRole('link', { name: new RegExp(t('donations.card.link')) })).toBeDefined();
  });

  it('should take the player to the settings from the header', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('appSettings.open') }));

    // Assert
    expect(location()).toBe('/settings');
  });

  it('should show La Palanca in the logo, which takes to the home of the public web', async () => {
    // Act
    await renderAtRoute(<HomeScreen />);

    // Assert
    const logo = screen.getByRole('link', { name: 'TheLever.app' });
    expect(logo.getAttribute('href')).toBe('/');
    expect(logo.querySelector('img')).not.toBeNull();
  });

  it('should say under each way to play how it is played', async () => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />);

    // Assert
    const describedBy = (button: HTMLElement) =>
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent;
    expect(describedBy(screen.getByRole('button', { name: t('home.playLive') }))).toBe(
      t('home.playLiveHint'),
    );
    expect(describedBy(screen.getByRole('button', { name: t('home.sendToGroup') }))).toBe(
      t('home.sendToGroupHint'),
    );
  });
});
