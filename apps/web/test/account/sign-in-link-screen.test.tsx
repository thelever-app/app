import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rememberSignInReturn } from '../../src/account/account-paths.ts';
import { SignInLinkScreen } from '../../src/account/sign-in-link-screen.tsx';
import type { SignInOutcome } from '../../src/identity/firebase-account.ts';
import { fakeSession } from '../support/account.tsx';
import { renderAtRoute } from '../support/routing.tsx';

const LINK = '/sign-in/link?oobCode=test-code';

function opening(outcome: SignInOutcome) {
  return vi
    .fn<(link: string, email?: string) => Promise<SignInOutcome>>()
    .mockResolvedValue(outcome);
}

describe('SignInLinkScreen', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('should say the account was created and go back to where the player was', async () => {
    // Arrange
    rememberSignInReturn('/settings');
    const openLink = opening({ kind: 'created', email: 'ana@example.com' });
    const { t, location } = await renderAtRoute(<SignInLinkScreen />, {
      at: LINK,
      account: { session: fakeSession({ openLink }) },
    });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('account.continue') }));

    // Assert
    expect(openLink).toHaveBeenCalledOnce();
    expect(openLink.mock.calls[0]?.[0]).toMatch(/\/sign-in\/link\?oobCode=test-code$/);
    expect(location()).toBe('/settings');
  });

  it('should open the link once, also when the screen is drawn again', async () => {
    // Arrange
    const session = fakeSession({
      openLink: opening({ kind: 'signed-in', email: 'ana@example.com' }),
    });
    const first = await renderAtRoute(<SignInLinkScreen />, { at: LINK, account: { session } });
    await screen.findByRole('heading', { name: first.t('account.signedIn') });
    first.unmount();

    // Act
    const { t } = await renderAtRoute(<SignInLinkScreen />, { at: LINK, account: { session } });

    // Assert
    expect(await screen.findByRole('heading', { name: t('account.signedIn') })).toBeDefined();
    expect(session.openLink).toHaveBeenCalledOnce();
  });

  it('should say it signed in to the account of the email', async () => {
    // Act
    const { t } = await renderAtRoute(<SignInLinkScreen />, {
      at: LINK,
      account: {
        session: fakeSession({
          openLink: opening({ kind: 'signed-in', email: 'ana@example.com' }),
        }),
      },
    });

    // Assert
    expect(await screen.findByRole('heading', { name: t('account.signedIn') })).toBeDefined();
    expect(screen.getByText('ana@example.com')).toBeDefined();
  });

  it('should send another link to the same email when it expired', async () => {
    // Arrange
    const sendLink = vi.fn(async () => {});
    const { t, location, locationState } = await renderAtRoute(<SignInLinkScreen />, {
      at: LINK,
      account: {
        session: fakeSession({
          openLink: opening({ kind: 'expired' }),
          waitingEmail: () => 'ana@example.com',
          sendLink,
        }),
      },
    });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('account.expired.again') }));

    // Assert
    await vi.waitFor(() => expect(location()).toBe('/sign-in'));
    expect(sendLink).toHaveBeenCalledWith('ana@example.com');
    expect(locationState()).toMatchObject({ sentTo: 'ana@example.com' });
  });

  it('should ask for the email when the link opened on another device', async () => {
    // Arrange
    const openLink = vi
      .fn<(link: string, email?: string) => Promise<SignInOutcome>>()
      .mockResolvedValueOnce({ kind: 'email-needed' })
      .mockResolvedValueOnce({ kind: 'signed-in', email: 'ana@example.com' });
    const { t } = await renderAtRoute(<SignInLinkScreen />, {
      at: LINK,
      account: { session: fakeSession({ openLink }) },
    });

    // Act
    fireEvent.change(await screen.findByLabelText(t('account.email')), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('account.confirm.enter') }));

    // Assert
    expect(await screen.findByRole('heading', { name: t('account.signedIn') })).toBeDefined();
    expect(openLink).toHaveBeenLastCalledWith(
      expect.stringContaining('oobCode'),
      'ana@example.com',
    );
  });
});
