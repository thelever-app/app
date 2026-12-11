import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountProvider, useAccount } from '../../src/account/account-context.tsx';
import { aHistoryEntry } from '../support/history.ts';
import { fakeSession, fakeSync } from '../support/account.tsx';

function Shown() {
  const { email, history, changed, keep } = useAccount();
  return (
    <>
      <p>
        {email ?? 'anónimo'} · {history.map(({ gameId }) => gameId).join()}
      </p>
      <button type="button" onClick={changed}>
        Cambiar
      </button>
      <button type="button" onClick={() => keep(aHistoryEntry())}>
        Guardar
      </button>
    </>
  );
}

describe('AccountProvider', () => {
  it('should show the device anonymous, with its history, and not touch the account', async () => {
    // Arrange
    const session = fakeSession();
    const sync = fakeSync();

    // Act
    render(
      <AccountProvider session={session} sync={sync} entries={() => [aHistoryEntry()]}>
        <Shown />
      </AccountProvider>,
    );

    // Assert
    expect(await screen.findByText('anónimo · test-game')).toBeDefined();
    expect(session.finishSigningIn).not.toHaveBeenCalled();
    expect(sync.withAccount).not.toHaveBeenCalled();
  });

  it('should pass the account what the device had, then show the history of both', async () => {
    // Arrange
    let entries = [aHistoryEntry({ gameId: 'test-game-device' })];
    const session = fakeSession({ email: vi.fn(async () => 'ana@example.com') });
    const sync = fakeSync({
      withAccount: vi.fn(async () => {
        entries = [...entries, aHistoryEntry({ gameId: 'test-game-account' })];
      }),
    });

    // Act
    render(
      <AccountProvider session={session} sync={sync} entries={() => entries}>
        <Shown />
      </AccountProvider>,
    );

    // Assert
    expect(
      await screen.findByText('ana@example.com · test-game-device,test-game-account'),
    ).toBeDefined();
    expect(session.finishSigningIn).toHaveBeenCalledOnce();
  });

  it('should bring the history of the account even while the device cannot pass it what it had', async () => {
    // Arrange
    const session = fakeSession({
      email: vi.fn(async () => 'ana@example.com'),
      finishSigningIn: vi.fn(() => Promise.reject(new Error('offline'))),
    });
    const sync = fakeSync();

    // Act
    render(
      <AccountProvider session={session} sync={sync} entries={() => []}>
        <Shown />
      </AccountProvider>,
    );

    // Assert
    await waitFor(() => expect(sync.withAccount).toHaveBeenCalledOnce());
  });

  it('should read the email again once the device signed in', async () => {
    // Arrange
    const email = vi.fn<() => Promise<string | undefined>>(async () => undefined);
    render(
      <AccountProvider session={fakeSession({ email })} sync={fakeSync()} entries={() => []}>
        <Shown />
      </AccountProvider>,
    );
    await screen.findByText(/anónimo/);
    email.mockResolvedValue('ana@example.com');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar' }));

    // Assert
    expect(await screen.findByText(/ana@example\.com/)).toBeDefined();
  });

  it('should keep a game that ended, saying whether the device has an account', async () => {
    // Arrange
    let entries: ReturnType<typeof aHistoryEntry>[] = [];
    const sync = fakeSync({
      keep: vi.fn(async (entry) => {
        entries = [entry];
      }),
    });
    render(
      <AccountProvider session={fakeSession()} sync={sync} entries={() => entries}>
        <Shown />
      </AccountProvider>,
    );
    await screen.findByText(/anónimo/);

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    // Assert
    await waitFor(() => expect(screen.getByText('anónimo · test-game')).toBeDefined());
    expect(sync.keep).toHaveBeenCalledWith(aHistoryEntry(), { signedIn: false });
  });
});
