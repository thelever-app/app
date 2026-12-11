import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignOutSheet } from '../../src/account/sign-out-sheet.tsx';
import { fakeSession } from '../support/account.tsx';
import { renderAtRoute } from '../support/routing.tsx';

describe('SignOutSheet', () => {
  it('should sign out once confirmed, and close', async () => {
    // Arrange
    const signOut = vi.fn(async () => {});
    const onClose = vi.fn();
    const { t } = await renderAtRoute(<SignOutSheet onClose={onClose} />, {
      account: { session: fakeSession({ signOut }) },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.signOut.confirm') }));

    // Assert
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(signOut).toHaveBeenCalledOnce();
  });

  it('should say it failed and read the account again when signing out stops halfway', async () => {
    // Arrange
    const email = vi.fn(async () => 'ana@example.com');
    const signOut = vi.fn(() => Promise.reject(new Error('offline')));
    const onClose = vi.fn();
    const { t } = await renderAtRoute(<SignOutSheet onClose={onClose} />, {
      account: { session: fakeSession({ email, signOut }) },
    });
    await vi.waitFor(() => expect(email).toHaveBeenCalledOnce());

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.signOut.confirm') }));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeDefined();
    await vi.waitFor(() => expect(email).toHaveBeenCalledTimes(2));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should not sign out when cancelled', async () => {
    // Arrange
    const signOut = vi.fn(async () => {});
    const onClose = vi.fn();
    const { t } = await renderAtRoute(<SignOutSheet onClose={onClose} />, {
      account: { session: fakeSession({ signOut }) },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.signOut.cancel') }));

    // Assert
    expect(onClose).toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });
});
