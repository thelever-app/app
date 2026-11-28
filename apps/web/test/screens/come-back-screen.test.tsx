import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { RequestToComeBackResponseDto } from '@thelever-app/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomApiError } from '../../src/room/room-api.ts';
import { ComeBackScreen } from '../../src/screens/come-back-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const WAITING: RequestToComeBackResponseDto = { status: 'waiting', joinedLate: false };

async function renderComeBack(
  answers: readonly RequestToComeBackResponseDto[],
  asked: () => Promise<RequestToComeBackResponseDto> = async () => WAITING,
) {
  const checks = [...answers];
  const api = fakeRoomApi({
    requestToComeBack: vi.fn(asked),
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

  it('should ask how it goes only once the room has the request', async () => {
    // Arrange
    let answer: (response: RequestToComeBackResponseDto) => void = () => {};
    const { api } = await renderComeBack(
      [],
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    // Act
    await nextCheck();
    const before = vi.mocked(api.checkRequestToComeBack).mock.calls.length;
    await act(async () => answer(WAITING));
    await nextCheck();

    // Assert
    expect(before).toBe(0);
    expect(api.checkRequestToComeBack).toHaveBeenCalledWith('test-room-id');
  });

  it('should ask again when the room no longer has the request, as the player still waits', async () => {
    // Arrange
    const { api, location, t } = await renderComeBack([{ status: 'none', joinedLate: false }]);

    // Act
    await nextCheck();

    // Assert
    await waitFor(() => expect(api.requestToComeBack).toHaveBeenCalledTimes(2));
    expect(location()).toBe('/rooms/test-room-id/come-back');
    expect(screen.getByRole('heading', { name: t('comeBack.title') })).toBeDefined();
  });

  it('should tell the player when the room is gone', async () => {
    // Act
    const { t } = await renderComeBack([], async () => {
      throw new RoomApiError('room-not-found');
    });

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('joinRefusal.room-not-found.title') }),
    ).toBeDefined();
  });
});
