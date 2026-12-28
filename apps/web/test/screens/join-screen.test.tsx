import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RoomApiError } from '../../src/room/room-api.ts';
import { JoinScreen } from '../../src/screens/join-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const PREVIEW = {
  roomId: 'test-room-id',
  ambience: 'classic' as const,
  hostNickname: 'Ana',
  hostAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const,
  variant: 'anonymous' as const,
  adultsOnly: true,
  compromisingDilemmas: false,
  players: [
    {
      nickname: 'Ana',
      avatar: { face: 'face-01' as const, hair: 'hair-01' as const, color: 'turquoise' as const },
    },
    {
      nickname: 'Luis',
      avatar: { face: 'face-02' as const, hair: 'hair-02' as const, color: 'mustard' as const },
    },
    {
      nickname: 'Marta',
      avatar: { face: 'face-03' as const, hair: 'hair-03' as const, color: 'lime' as const },
    },
    {
      nickname: 'Pablo',
      avatar: { face: 'face-04' as const, hair: 'hair-04' as const, color: 'coral' as const },
    },
  ],
  suggestedAvatar: { face: 'face-05' as const, hair: 'hair-05' as const, color: 'sky' as const },
};

async function renderJoin(
  previewRoom: (code: string) => Promise<typeof PREVIEW>,
  joinRoom: () => Promise<{ playerId: string; joinedLate: boolean }> = async () => ({
    playerId: 'test-luis-id',
    joinedLate: false,
  }),
) {
  return renderAtRoute(<JoinScreen />, {
    api: fakeRoomApi({ previewRoom: vi.fn(previewRoom), joinRoom: vi.fn(joinRoom) }),
    at: '/join/K7M2Q',
    path: '/join/:code',
  });
}

describe('JoinScreen', () => {
  it('should show whose room it is, who and how many are in it and what kind it is, before joining', async () => {
    // Act
    const { t } = await renderJoin(async () => PREVIEW);

    // Assert
    expect(await screen.findByTestId('room-of')).toHaveProperty(
      'textContent',
      t('joinRoom.roomOf', { host: 'Ana', code: 'K7M2Q' }),
    );
    expect(screen.getByTestId('player-count').textContent).toBe(
      t('joinRoom.inTheRoom', { count: 4 }),
    );
    const avatars = screen.getByTestId('room-avatars').querySelectorAll('[data-face]');
    expect([...avatars].map((avatar) => avatar.getAttribute('data-face'))).toEqual([
      'face-01',
      'face-02',
      'face-03',
      'face-04',
    ]);
    expect(screen.getByTestId('room-variant').textContent).toContain(t('variant.anonymous.name'));
    expect(screen.getByTestId('room-adults-only').textContent).toBe(
      `${t('lobby.adults.name')} ${t('lobby.adults.text')}`,
    );
    expect(screen.getByRole('textbox', { name: t('joinRoom.nickname') })).toBeDefined();
  });

  it('should take who touches the logo to the start, with no room to leave yet', async () => {
    // Arrange
    const { location } = await renderJoin(async () => PREVIEW);
    await screen.findByTestId('room-of');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'TheLever.app' }));

    // Assert
    expect(location()).toBe('/app');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should tell the player when no room has that code, and take them back to type another', async () => {
    // Arrange
    const { t, location } = await renderJoin(async () => {
      throw new RoomApiError('room-code-not-found');
    });
    const heading = await screen.findByRole('heading', {
      name: t('joinRefusal.room-code-not-found.title'),
    });

    // Act
    fireEvent.click(
      screen.getByRole('button', { name: t('joinRefusal.room-code-not-found.action') }),
    );

    // Assert
    expect(heading).toBeDefined();
    expect(location()).toBe('/join');
  });

  it('should take whoever typed the code to the start when the room turns them away on joining', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<JoinScreen />, {
      api: fakeRoomApi({
        previewRoom: vi.fn(async () => PREVIEW),
        joinRoom: vi.fn(async () => {
          throw new RoomApiError('room-full');
        }),
      }),
      at: { pathname: '/join/K7M2Q', state: { fromCode: true } },
      path: '/join/:code',
    });
    fireEvent.change(await screen.findByRole('textbox', { name: t('joinRoom.nickname') }), {
      target: { value: 'Luis' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('joinRoom.submit') }));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('joinRefusal.room-full.action') }));

    // Assert
    expect(location()).toBe('/app');
  });

  it('should leave the room behind, at full screen, when it turns the player away on joining', async () => {
    // Arrange
    const { t } = await renderJoin(
      async () => PREVIEW,
      async () => {
        throw new RoomApiError('room-full');
      },
    );
    fireEvent.change(await screen.findByRole('textbox', { name: t('joinRoom.nickname') }), {
      target: { value: 'Luis' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('joinRoom.submit') }));

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('joinRefusal.room-full.title') }),
    ).toBeDefined();
    expect(screen.queryByTestId('room-of')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('should show the fewest players of the room next to its ambience', async () => {
    // Act
    const { t } = await renderJoin(async () => PREVIEW);

    // Assert
    const ambience = await screen.findByTestId('room-ambience');
    expect(within(ambience).getByTestId('minimum-players').textContent).toBe(
      t('badges.players', { minimum: 3 }),
    );
    expect(within(ambience).queryByTestId('anonymous-badge')).toBeNull();
  });

  it('should leave the room of their own the host came from, on joining this one', async () => {
    // Arrange
    const joinRoom = vi.fn(async () => ({ playerId: 'test-luis-id', joinedLate: false }));
    const { t } = await renderAtRoute(<JoinScreen />, {
      api: fakeRoomApi({ previewRoom: vi.fn(async () => PREVIEW), joinRoom }),
      at: { pathname: '/join/K7M2Q', state: { fromCode: true, leavingRoomId: 'test-own-room-id' } },
      path: '/join/:code',
    });
    fireEvent.change(await screen.findByRole('textbox', { name: t('joinRoom.nickname') }), {
      target: { value: 'Luis' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('joinRoom.submit') }));

    // Assert
    await waitFor(() => expect(joinRoom).toHaveBeenCalled());
    expect(joinRoom.mock.calls[0]).toEqual([
      'test-room-id',
      'Luis',
      PREVIEW.suggestedAvatar,
      [],
      'test-own-room-id',
    ]);
  });
});
