import type { ErrorCodeDto } from '@thelever-app/protocol';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NoReturnScreen } from '../../src/screens/no-return-screen.tsx';
import { renderWithProviders } from '../support/render.tsx';

async function renderNoReturn(code: ErrorCodeDto | undefined) {
  const onReload = vi.fn();
  const onHome = vi.fn();
  const { t } = await renderWithProviders(
    <NoReturnScreen code={code} onReload={onReload} onHome={onHome} />,
  );
  return { onReload, onHome, t };
}

describe('NoReturnScreen', () => {
  it.each([
    ['game-not-found', 'gone'],
    ['room-not-found', 'gone'],
    ['player-not-in-game', 'device'],
    ['player-not-in-room', 'device'],
  ] as const)('should explain %s and take the player back to the start', async (code, variant) => {
    // Arrange
    const { onHome, onReload, t } = await renderNoReturn(code);
    expect(screen.getByRole('heading', { name: t(`noReturn.${variant}.title`) })).toBeDefined();
    expect(screen.getByText(t(`noReturn.${variant}.text`))).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t(`noReturn.${variant}.action`) }));

    // Assert
    expect(onHome).toHaveBeenCalledOnce();
    expect(onReload).not.toHaveBeenCalled();
  });

  it.each([
    'game-not-found',
    'player-not-in-room',
    'unsupported-contract-version',
    'invalid-token',
    'player-expelled',
  ] as const)('should always let the player go back to the start for %s', async (code) => {
    // Arrange
    const { onHome, t } = await renderNoReturn(code);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.back') }));

    // Assert
    expect(onHome).toHaveBeenCalledOnce();
  });

  it.each([
    ['unsupported-contract-version', 'update'],
    ['invalid-token', 'identity'],
    ['invalid-message', 'identity'],
    [undefined, 'identity'],
  ] as const)('should offer to reload for %s', async (code, variant) => {
    // Arrange
    const { onReload, t } = await renderNoReturn(code);
    expect(screen.getByRole('heading', { name: t(`noReturn.${variant}.title`) })).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t(`noReturn.${variant}.action`) }));

    // Assert
    expect(onReload).toHaveBeenCalledOnce();
  });

  it('should tell an expelled player and take them back to the start', async () => {
    // Arrange
    const { onHome, t } = await renderNoReturn('player-expelled');
    expect(screen.getByRole('heading', { name: t('noReturn.expelled.title') })).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('noReturn.expelled.action') }));

    // Assert
    expect(onHome).toHaveBeenCalledOnce();
  });

  it('should show the mascot even when the screen comes because the network went', async () => {
    // Act
    await renderNoReturn('player-expelled');

    // Assert
    expect(document.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
  });
});
