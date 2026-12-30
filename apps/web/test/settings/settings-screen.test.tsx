import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsScreen } from '../../src/settings/settings-screen.tsx';
import { fakeSession } from '../support/account.tsx';
import { aHistoryEntry } from '../support/history.ts';
import { ResearchConsentProvider } from '../../src/research/research-consent-context.tsx';
import {
  fakeRoomApi,
  FIRST_ACCESS_DONE,
  renderAtRoute,
  TEST_DONATION_URL,
} from '../support/routing.tsx';

describe('SettingsScreen', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('should start with the way to support TheLever, outside the app, saying it gives no advantage', async () => {
    // Arrange
    const { t } = await renderAtRoute(<SettingsScreen />);

    // Act
    const links = screen.getAllByRole('link');

    // Assert
    const first = links.find((link) => link.getAttribute('href') !== '/app');
    expect(first?.getAttribute('aria-label')).toBe(t('appSettings.support.label'));
    expect(first?.getAttribute('href')).toBe(TEST_DONATION_URL);
    expect(first?.getAttribute('target')).toBe('_blank');
    expect(first?.textContent).toContain(t('appSettings.support.text'));
  });

  it('should not offer to support TheLever inside the app of Google Play', async () => {
    // Act
    const { t } = await renderAtRoute(<SettingsScreen />, { inPlayApp: true });

    // Assert
    expect(screen.queryByText(t('appSettings.support.title'))).toBeNull();
  });

  it('should show the app in the language chosen at once, and keep it on the device', async () => {
    // Arrange
    const { t, i18n } = await renderAtRoute(<SettingsScreen />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('appSettings.language')) }));
    const current = screen.getByRole('button', { name: 'Español' });
    fireEvent.click(screen.getByRole('button', { name: 'English' }));

    // Assert
    expect(current.getAttribute('aria-current')).toBe('true');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeDefined();
    expect(i18n.language).toBe('en');
    expect(localStorage.getItem('thelever.language')).toBe('en');
  });

  it('should lead an adult to the research question from «Privacidad y datos», right after their data', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(
      <ResearchConsentProvider research={FIRST_ACCESS_DONE.research} onChanged={vi.fn()}>
        <SettingsScreen />
      </ResearchConsentProvider>,
    );
    const privacy = screen.getByRole('region', { name: t('appSettings.privacy') });
    const rows = within(privacy).getAllByRole('link');

    // Act
    fireEvent.click(
      within(privacy).getByRole('link', { name: new RegExp(t('appSettings.research')) }),
    );

    // Assert
    expect(rows[1]?.textContent).toContain(t('appSettings.yourData'));
    expect(rows[2]?.textContent).toContain(t('appSettings.research'));
    expect(rows[2]?.textContent).toContain(t('appSettings.researchDetail'));
    expect(location()).toBe('/settings/research');
  });

  it('should not show the research question to who is under 18', async () => {
    // Act
    const { t } = await renderAtRoute(
      <ResearchConsentProvider research={null} onChanged={vi.fn()}>
        <SettingsScreen />
      </ResearchConsentProvider>,
    );

    // Assert
    expect(screen.queryByText(t('appSettings.research'))).toBeNull();
  });

  it('should mute and unmute the game with the same preference as the room', async () => {
    // Arrange
    const { t, preference } = await renderAtRoute(<SettingsScreen />);
    const sound = screen.getByRole('switch', { name: t('sound.label') });

    // Act
    fireEvent.click(sound);

    // Assert
    expect(preference.isMuted()).toBe(true);
    expect((sound as HTMLInputElement).checked).toBe(false);
  });

  it('should open the privacy policy, the terms and the legal notice of the public web in its language', async () => {
    // Arrange
    const { t } = await renderAtRoute(<SettingsScreen />);

    // Act
    const href = (name: string) =>
      screen.getByRole('link', { name: new RegExp(name) }).getAttribute('href');

    // Assert
    expect(href(t('appSettings.privacyPolicy'))).toBe('/es/privacidad-de-la-app');
    expect(href(t('appSettings.terms'))).toBe('/es/condiciones-de-uso');
    expect(href(t('appSettings.legalNotice'))).toBe('/es/aviso-legal');
  });

  it('should take to how TheLever is funded and to the credits', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<SettingsScreen />);

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('appSettings.credits') }));

    // Assert
    expect(location()).toBe('/settings/credits');
    expect(screen.getByRole('link', { name: t('appSettings.funding') }).getAttribute('href')).toBe(
      '/settings/funding',
    );
  });

  it('should neither show nor offer to change the declared age', async () => {
    // Act
    await renderAtRoute(<SettingsScreen />);

    // Assert
    expect(screen.queryByText(/\bedad\b|\baño de nacimiento\b/i)).toBeNull();
  });
});

describe('ContactScreen', () => {
  it('should show the contact email, the languages it is answered in and the way to the web form', async () => {
    // Arrange
    const { ContactScreen } = await import('../../src/settings/contact-screen.tsx');

    // Act
    const { t } = await renderAtRoute(<ContactScreen />);

    // Assert
    expect(screen.getByText('privacidad@thelever.app')).toBeDefined();
    expect(screen.getByText(t('contact.writeText'))).toBeDefined();
    expect(screen.getByRole('link', { name: t('contact.openForm') }).getAttribute('href')).toBe(
      '/denunciar',
    );
  });

  it('should open the web form saying it comes from the app, so it leads back', async () => {
    // Arrange
    const { ContactScreen } = await import('../../src/settings/contact-screen.tsx');
    const { t, location, locationState } = await renderAtRoute(<ContactScreen />);

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('contact.openForm') }));

    // Assert
    expect(location()).toBe('/denunciar');
    expect(locationState()).toEqual({ fromApp: true });
  });

  it('should be one row of About in the settings', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<SettingsScreen />);

    // Act
    fireEvent.click(screen.getByRole('link', { name: new RegExp(t('appSettings.contact')) }));

    // Assert
    expect(location()).toBe('/settings/contact');
  });

  it('should open the sheet to give feedback from a row of About, saying it comes from the settings', async () => {
    // Arrange
    const giveFeedback = vi.fn(async () => undefined);
    const { t } = await renderAtRoute(<SettingsScreen />, { api: fakeRoomApi({ giveFeedback }) });
    const about = screen.getByRole('region', { name: t('appSettings.about') });

    // Act
    fireEvent.click(
      within(about).getByRole('button', { name: new RegExp(t('appSettings.feedback')) }),
    );
    const sheet = screen.getByRole('dialog', { name: t('feedback.settingsTitle') });
    fireEvent.click(within(sheet).getByRole('button', { name: t('feedback.faces.5') }));
    fireEvent.click(within(sheet).getByRole('button', { name: t('feedback.send') }));

    // Assert
    await waitFor(() =>
      expect(giveFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ rating: 5, moment: 'settings', ambience: null }),
      ),
    );
  });

  it('should offer to sign in without an account, and show the games the device keeps', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<SettingsScreen />, {
      at: '/settings',
      account: { history: [aHistoryEntry(), aHistoryEntry({ gameId: 'test-game-2' })] },
    });
    const games = screen.getByRole('link', { name: new RegExp(t('history.title')) });

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('account.signIn') }));

    // Assert
    expect(games.textContent).toContain(t('appSettings.gamesHere', { count: 2 }));
    expect(games.getAttribute('href')).toBe('/history');
    expect(location()).toBe('/sign-in');
  });

  it('should show the email of the account and sign out after confirming it', async () => {
    // Arrange
    const signOut = vi.fn(async () => {});
    const { t } = await renderAtRoute(<SettingsScreen />, {
      account: {
        session: fakeSession({ email: vi.fn(async () => 'ana@example.com'), signOut }),
      },
    });
    expect(await screen.findByText('ana@example.com')).toBeDefined();
    expect(screen.getByText(t('appSettings.connected'))).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.signOut.confirm') }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: t('account.signOut.confirm'),
      }),
    );

    // Assert
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
  });
});
