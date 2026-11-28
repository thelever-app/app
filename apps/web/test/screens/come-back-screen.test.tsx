import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { RequestToComeBackResponseDto } from '@thelever-app/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComeBackScreen } from '../../src/screens/come-back-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const WAITING: RequestToComeBackResponseDto = { status: 'waiting', joinedLate: false };

async function renderComeBack(answers: readonly RequestToComeBackResponseDto[]) {
  const checks = [...answers];
  const api = fakeRoomApi({
    requestToComeBack: vi.fn(async () => WAITING),
    checkRequestToComeBack: vi.fn(async () => checks.shift() ?? WAITING),
    cancelRequestToComeBack: vi.fn(async () => {}),
  });
  const rendered = await renderAtRoute(<ComeBackScreen />, {
    api,
    at: '/rooms/test-room-id/come-back',
    path: '/rooms/:roomId/come-back',
  });
  return { ...rendered, api };
}

/** Lets the screen ask how its request goes once more. */
async function nextCheck(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000);
  });
}

describe('ComeBackScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should ask the host to come back and say it waits for them', async () => {
    // Act
    const { api, t } = await renderComeBack([]);

    // Assert
    expect(await screen.findByRole('heading', { name: t('comeBack.title') })).toBeDefined();
    expect(api.requestToComeBack).toHaveBeenCalledWith('test-room-id');
    expect(screen.getByText(t('comeBack.waiting'))).toBeDefined();
  });

  it('should take the player into the room once the host lets them in', async () => {
    // Arrange
    const { location, locationState } = await renderComeBack([
      { status: 'let-in', joinedLate: true },
    ]);

    // Act
    await nextCheck();

    // Assert
    await waitFor(() => expect(location()).toBe('/rooms/test-room-id'));
    expect(locationState()).toEqual({ joinedLate: true });
  });

  it('should tell the player when the host does not let them in', async () => {
    // Arrange
    const { t } = await renderComeBack([{ status: 'refused', joinedLate: false }]);

    // Act
    await nextCheck();

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('joinRefusal.player-expelled.title') }),
    ).toBeDefined();
  });

  it('should stop asking and go back to the start when the player cancels', async () => {
    // Arrange
    const { api, location, t } = await renderComeBack([]);
    await screen.findByRole('heading', { name: t('comeBack.title') });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('comeBack.cancel') }));

    // Assert
    await waitFor(() => expect(location()).toBe('/app'));
    expect(api.cancelRequestToComeBack).toHaveBeenCalledWith('test-room-id');
  });
});
