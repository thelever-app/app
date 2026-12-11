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
