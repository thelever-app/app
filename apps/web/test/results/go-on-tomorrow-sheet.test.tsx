import type { GameStateDto } from '@thelever-app/protocol';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultsPhase } from '../../src/phases/results-phase.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
import { fakeConnection } from '../support/fake-connection.ts';
import { aGame } from '../support/game.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { RoomProvider } from '../../src/room/room-provider.tsx';

type Tomorrow = NonNullable<GameStateDto['gameForTomorrow']>;

const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

/** What the end of the game says to Ana of the game for tomorrow, with Luis and Marta in the group. */
function tomorrow(overrides: Partial<Tomorrow> = {}): Tomorrow {
  return {
    members: ['Ana', 'Luis', 'Marta'].map((nickname) => ({ nickname, avatar: AVATAR })),
    missingMembers: 0,
    adultsOnly: false,
    sent: null,
    ...overrides,
  };
}

const SENT = {
  sentGameId: 'test-sent-game-id',
  senderNickname: 'Luis',
  sentByYou: false,
  inGame: true,
  deadlineAt: new Date(2026, 11, 24, 23, 40).toISOString(),
};

function atTheEnd(overrides: Partial<Tomorrow> = {}): GameStateDto {
  return aGame({
    stage: { kind: 'ended', movedOnBy: null, step: null },
    ranking: [{ playerId: 'test-ana-id', points: 3, position: 1, mentalist: false }],
    gameForTomorrow: tomorrow(overrides),
  });
}

/** The end of the game in the room of the address, on a device with a share sheet. */
async function renderTheEnd(game: GameStateDto, api = {}) {
  const fake = fakeConnection();
  await renderAtRoute(
    <RoomProvider connection={fake.connection} fallback={null} rejected={() => null}>
      <ResultsPhase onShowQr={() => {}} />
    </RoomProvider>,
    { api: fakeRoomApi(api), at: '/rooms/test-room-id', path: '/rooms/:roomId' },
  );
  act(() => fake.deliver(game));
  return fake;
}

/** «Seguir mañana», from the footer of the end. */
async function openSheet(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Seguir mañana' }));
  return screen.findByRole('dialog', { name: 'Seguir mañana' });
}

describe('GoOnTomorrowSheet', () => {
  const share = vi.fn<(data: ShareData) => Promise<void>>(async () => undefined);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23, 23, 40) });
    share.mockClear();
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'share');
    localStorage.clear();
  });

  it('should say who plays and when the result comes out, before sending it', async () => {
    // Arrange
    await renderTheEnd(atTheEnd());

    // Act
    const sheet = await openSheet();

    // Assert
    expect(
      within(sheet).getByText(
        '5 dilemas nuevos. Cada uno vota desde su dispositivo y el resultado sale mañana a las 23:40.',
      ),
    ).toBeDefined();
    const members = within(sheet).getByRole('list', { name: 'Quiénes juegan' });
    expect(
      within(members)
        .getAllByRole('listitem')
        .map((member) => member.getAttribute('aria-label')),
    ).toEqual(['Ana', 'Luis', 'Marta']);
  });

  it('should send it to the group and open the share sheet with its link, and count the share', async () => {
    // Arrange
    const goOnTomorrow = vi.fn(async () => ({ ...SENT, senderNickname: 'Ana' }));
    const shareSentGame = vi.fn(async () => undefined);
    await renderTheEnd(atTheEnd(), { goOnTomorrow, shareSentGame });
    const sheet = await openSheet();

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'Enviar al grupo' }));

    // Assert
    await waitFor(() =>
      expect(shareSentGame).toHaveBeenCalledWith('test-sent-game-id', 'invitation'),
    );
    expect(goOnTomorrow).toHaveBeenCalledExactlyOnceWith('test-room-id', 'mañana a las 23:40');
    expect(share).toHaveBeenCalledExactlyOnceWith({
      title: 'TheLever',
      text: 'Ana os ha enviado una partida de TheLever. Votad antes de mañana a las 23:40',
      url: `${window.location.origin}/sent/test-sent-game-id`,
    });
  });

  it('should say who has sent it and until when to vote, and share its link', async () => {
    // Arrange
    const shareSentGame = vi.fn(async () => undefined);
    await renderTheEnd(atTheEnd({ sent: SENT, adultsOnly: true }), { shareSentGame });
    const sheet = await openSheet();

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'Compartir enlace' }));

    // Assert
    expect(
      within(sheet).getByText(
        'Luis ya ha enviado la partida. Vota desde tu dispositivo hasta mañana a las 23:40. La tienes en el inicio.',
      ),
    ).toBeDefined();
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    expect(share.mock.calls[0]?.[0].text).toBe(
      'Luis os ha enviado una partida de TheLever. Votad antes de mañana a las 23:40 · Solo +18',
    );
  });

  it('should not count a share the player closed', async () => {
    // Arrange
    const shareSentGame = vi.fn(async () => undefined);
    share.mockRejectedValueOnce(new DOMException('Share canceled', 'AbortError'));
    await renderTheEnd(atTheEnd({ sent: SENT }), { shareSentGame });
    const sheet = await openSheet();

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'Compartir enlace' }));

    // Assert
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    await act(async () => {});
    expect(shareSentGame).not.toHaveBeenCalled();
  });

  it('should tell who joined once it was sent that they are not in it, without its link', async () => {
    // Arrange
    await renderTheEnd(atTheEnd({ sent: { ...SENT, inGame: false } }));

    // Act
    const sheet = await openSheet();

    // Assert
    expect(
      within(sheet).getByText(
        'Luis ya ha enviado la partida a estas personas. Tú no estás en ella.',
      ),
    ).toBeDefined();
    expect(within(sheet).queryByRole('button', { name: 'Compartir enlace' })).toBeNull();
  });

  it('should say how many players are missing, and not send it', async () => {
    // Arrange
    await renderTheEnd(atTheEnd({ missingMembers: 1 }));

    // Act
    const sheet = await openSheet();

    // Assert
    expect(
      within(sheet).getByText('Falta 1 jugador en la sala para poder enviar la partida.'),
    ).toBeDefined();
    expect(within(sheet).getByRole('button', { name: 'Enviar al grupo' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('should say it could not be sent, and let the player try again', async () => {
    // Arrange
    const goOnTomorrow = vi.fn(async () => {
      throw new RoomApiError(undefined);
    });
    await renderTheEnd(atTheEnd(), { goOnTomorrow });
    const sheet = await openSheet();

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'Enviar al grupo' }));

    // Assert
    expect((await within(sheet).findByRole('alert')).textContent).toBe(
      'Algo ha fallado. Inténtalo otra vez.',
    );
    expect(within(sheet).getByRole('button', { name: 'Enviar al grupo' })).toHaveProperty(
      'disabled',
      false,
    );
    expect(share).not.toHaveBeenCalled();
  });
});
