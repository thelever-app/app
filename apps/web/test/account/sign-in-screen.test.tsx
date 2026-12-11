import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signInReturn } from '../../src/account/account-paths.ts';
import { RESEND_SECONDS, SignInScreen } from '../../src/account/sign-in-screen.tsx';
import { fakeSession } from '../support/account.tsx';
import { renderAtRoute } from '../support/routing.tsx';

const FROM_SETTINGS = { pathname: '/sign-in', state: { returnTo: '/settings' } };

describe('SignInScreen', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('should say what the email is used for, and for news or advertising only with permission', async () => {
    // Act
    const { t } = await renderAtRoute(<SignInScreen />, { at: FROM_SETTINGS });

    // Assert
    expect(screen.getByRole('heading', { name: t('account.form.title') })).toBeDefined();
    expect(screen.getByText(t('account.form.use'))).toBeDefined();
    expect(t('account.form.use')).toContain('Para novedades o publicidad, solo si nos das permiso');
  });

  it('should ask for the email until it reads as one', async () => {
    // Arrange
    const { t } = await renderAtRoute(<SignInScreen />, { at: FROM_SETTINGS });
    const send = screen.getByRole('button', { name: t('account.form.missing') });

    // Act
    fireEvent.change(screen.getByLabelText(t('account.email')), { target: { value: 'ana@' } });

    // Assert
    expect((send as HTMLButtonElement).disabled).toBe(true);
  });

  it('should send the link, remember where to go back and show where it went', async () => {
    // Arrange
    const sendLink = vi.fn(async () => {});
    const { t } = await renderAtRoute(<SignInScreen />, {
      at: FROM_SETTINGS,
      account: { session: fakeSession({ sendLink }) },
    });

    // Act
    fireEvent.change(screen.getByLabelText(t('account.email')), {
      target: { value: ' ana@example.com ' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('account.form.send') }));

    // Assert
    expect(await screen.findByRole('heading', { name: t('account.check.title') })).toBeDefined();
    expect(sendLink).toHaveBeenCalledWith('ana@example.com');
    expect(screen.getByText('ana@example.com').tagName).toBe('STRONG');
    expect(signInReturn()).toBe('/settings');
  });

  it('should send the link again only after 30 seconds', async () => {
    // Arrange
    const sendLink = vi.fn(async () => {});
    const { t } = await renderAtRoute(<SignInScreen />, {
      account: { session: fakeSession({ sendLink }) },
    });
    vi.useFakeTimers();
    fireEvent.change(screen.getByLabelText(t('account.email')), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('account.form.send') }));
    await act(async () => {});
    const waiting = screen.getByRole('button', {
      name: t('account.check.resendIn', { time: '0:30' }),
    });

    // Act
    for (let second = 0; second < RESEND_SECONDS; second += 1) {
      act(() => vi.advanceTimersByTime(1000));
    }
    fireEvent.click(screen.getByRole('button', { name: t('account.check.resend') }));

    // Assert
    expect((waiting as HTMLButtonElement).disabled).toBe(true);
    expect(sendLink).toHaveBeenCalledTimes(2);
  });

  it('should go back to the email to change it', async () => {
    // Arrange
    const { t } = await renderAtRoute(<SignInScreen />, {
      at: { pathname: '/sign-in', state: { sentTo: 'ana@example.com' } },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.check.change') }));

    // Assert
    expect((screen.getByLabelText(t('account.email')) as HTMLInputElement).value).toBe(
      'ana@example.com',
    );
  });

  it('should say the link could not be sent', async () => {
    // Arrange
    const { t } = await renderAtRoute(<SignInScreen />, {
      account: {
        session: fakeSession({ sendLink: vi.fn(() => Promise.reject(new Error('down'))) }),
      },
    });

    // Act
    fireEvent.change(screen.getByLabelText(t('account.email')), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('account.form.send') }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe(t('account.sendFailed'));
  });
});
