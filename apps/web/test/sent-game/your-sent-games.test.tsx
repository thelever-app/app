import type { YourSentGamesResponseDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RoomApi } from '../../src/room/room-api.ts';
import { YourSentGames } from '../../src/sent-game/your-sent-games.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { asLuis, aSentGame } from '../support/sent-game.ts';

type Game = YourSentGamesResponseDto['sentGames'][number];

const NOW = new Date(2026, 11, 3, 14, 0);
const HOUR_MS = 60 * 60 * 1000;

/** A game of 5 dilemmas among 4, sent by that sender, that closes in that many hours. */
function game(sentGameId: string, sender: string, overrides: Partial<Game>, closesIn = 8): Game {
  return {
    sentGameId,
    name: null,
    sender: { nickname: sender, avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } },
    state: 'your-turn',
    dilemmaCount: 5,
    dilemmasLeft: 5,
    waitingFor: [],
    finishedCount: 0,
    memberCount: 4,
    deadlineAt: new Date(NOW.getTime() + closesIn * HOUR_MS).toISOString(),
    ...overrides,
  };
}

function renderWith(sentGames: readonly Game[] | Error, more: Partial<RoomApi> = {}) {
  const yourSentGames = vi.fn(async () => {
    if (sentGames instanceof Error) throw sentGames;
    return { sentGames: [...sentGames], serverTime: NOW.toISOString() };
  });
  const api = fakeRoomApi({ yourSentGames, ...more });
  return renderAtRoute(<YourSentGames />, { api }).then((rendered) => ({ ...rendered, api }));
}

/** The menu of the game on its row. */
async function openOptions(name: string): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: `Opciones de «${name}»` }));
  return screen.findByRole('dialog', { name });
}

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe('YourSentGames', () => {
  it('should list each game with where the member stands, and open its link', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    const { location } = await renderWith([
      game('test-ana', 'Ana', { dilemmasLeft: 3 }),
      game('test-marta', 'Marta', { state: 'result', finishedCount: 4, dilemmasLeft: 0 }),
      game(
        'test-pablo',
        'Pablo',
        { state: 'waiting', dilemmasLeft: 0, waitingFor: ['Luis', 'Sara'] },
        19,
      ),
    ]);

    // Act
    const section = await screen.findByRole('region', { name: 'Partidas enviadas' });
    const games = within(section).getAllByRole('link');

    // Assert
    expect(games.map(({ textContent }) => textContent)).toEqual([
      'Partida de AnaTe toca responderTe faltan 3 de 5 dilemas · cierra hoy a las 22:00',
      'Partida de MartaYa está el resultadoHabéis votado 4 de 4',
      'Partida de PabloEsperando a Luis y Sara · cierra mañana a las 9:00',
    ]);
    fireEvent.click(games[0]!);
    expect(location()).toBe('/sent/test-ana');
  });

  it('should title a game by its name, saying who sent it', async () => {
    // Act
    await renderWith([game('test-ana', 'Ana', { name: 'Cena del viernes', dilemmasLeft: 3 })]);

    // Assert
    const section = await screen.findByRole('region', { name: 'Partidas enviadas' });
    expect(within(section).getByRole('link').textContent).toMatch(
      /^Cena del viernesTe toca responderDe Ana · Te faltan 3 de 5 dilemas · cierra /,
    );
  });

  it('should leave out a result the device already went through to its end', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-marta', '1');

    // Act
    await renderWith([
      game('test-ana', 'Ana', {}),
      game('test-marta', 'Marta', { state: 'result', dilemmasLeft: 0 }),
    ]);

    // Assert
    const section = await screen.findByRole('region', { name: 'Partidas enviadas' });
    expect(within(section).getAllByRole('link')).toHaveLength(1);
  });

  it('should let the member say they will not play, once confirmed, and ask for the games again', async () => {
    // Arrange
    const sitOut = vi.fn(async () => {});
    const yourSentGames = vi
      .fn<RoomApi['yourSentGames']>()
      .mockResolvedValueOnce({
        sentGames: [game('test-ana', 'Ana', {})],
        serverTime: NOW.toISOString(),
      })
      .mockResolvedValue({ sentGames: [], serverTime: NOW.toISOString() });
    await renderWith([], { yourSentGames, sentGame: async () => asLuis(), sitOut });
    const menu = await openOptions('Partida de Ana');
    const removing = within(menu).queryByRole('button', { name: 'Quitar del inicio' });

    // Act
    fireEvent.click(within(menu).getByRole('button', { name: 'No voy a jugar' }));
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: '¿No vas a jugar?' })).getByRole('button', {
        name: 'No voy a jugar',
      }),
    );

    // Assert
    expect(removing).toBeNull();
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Partidas enviadas' })).toBeNull(),
    );
    expect(sitOut).toHaveBeenCalledExactlyOnceWith('test-ana');
  });

  it('should claim the nickname kept for the device before saying they will not play', async () => {
    // Arrange
    const asked: string[] = [];
    await renderWith([game('test-ana', 'Ana', {})], {
      sentGame: async () => aSentGame({ keptForYou: 'test-luis' }),
      claimNickname: async (_, memberId) => void asked.push(`claim ${memberId}`),
      sitOut: async () => void asked.push('sit out'),
    });
    const menu = await openOptions('Partida de Ana');

    // Act
    fireEvent.click(within(menu).getByRole('button', { name: 'No voy a jugar' }));
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: '¿No vas a jugar?' })).getByRole('button', {
        name: 'No voy a jugar',
      }),
    );

    // Assert
    await waitFor(() => expect(asked).toEqual(['claim test-luis', 'sit out']));
  });

  it('should say that it could not take that they will not play', async () => {
    // Arrange
    await renderWith([game('test-ana', 'Ana', {})], {
      sentGame: async () => {
        throw new Error('offline');
      },
    });
    const menu = await openOptions('Partida de Ana');

    // Act
    fireEvent.click(within(menu).getByRole('button', { name: 'No voy a jugar' }));
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: '¿No vas a jugar?' })).getByRole('button', {
        name: 'No voy a jugar',
      }),
    );

    // Assert
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(screen.getByRole('link', { name: /Partida de Ana/ })).toBeDefined();
  });

  it.each(['waiting', 'result'] as const)(
    'should remove from the home for good a game that is %s',
    async (state) => {
      // Arrange
      const games = [
        game('test-ana', 'Ana', {}),
        game('test-marta', 'Marta', { state, dilemmasLeft: 0, waitingFor: ['Luis'] }),
      ];
      const { unmount } = await renderWith(games);
      const menu = await openOptions('Partida de Marta');

      // Act
      fireEvent.click(within(menu).getByRole('button', { name: 'Quitar del inicio' }));

      // Assert
      await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(1));
      unmount();
      await renderWith(games);
      expect((await screen.findAllByRole('link')).map(({ textContent }) => textContent)).toEqual([
        expect.stringContaining('Partida de Ana'),
      ]);
    },
  );

  it('should offer no menu to the sender who does not play it, who still manages it', async () => {
    // Act
    await renderWith([
      game('test-ana', 'Ana', { state: 'waiting', dilemmasLeft: 3, waitingFor: ['Luis'] }),
    ]);

    // Assert
    const section = await screen.findByRole('region', { name: 'Partidas enviadas' });
    expect(within(section).getByRole('link')).toBeDefined();
    expect(within(section).queryByRole('button')).toBeNull();
  });

  it('should leave the focus on the title once a row goes', async () => {
    // Arrange
    await renderWith([
      game('test-ana', 'Ana', {}),
      game('test-marta', 'Marta', { state: 'result', dilemmasLeft: 0 }),
    ]);
    const menu = await openOptions('Partida de Marta');

    // Act
    fireEvent.click(within(menu).getByRole('button', { name: 'Quitar del inicio' }));

    // Assert
    const title = screen.getByRole('heading', { name: 'Partidas enviadas' });
    await waitFor(() => expect(document.activeElement).toBe(title));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(title);
  });

  it('should show nothing without games, or when it cannot ask for them', async () => {
    for (const answer of [[], new Error('offline')]) {
      // Act
      const { api, unmount } = await renderWith(answer);

      // Assert
      await waitFor(() => expect(api.yourSentGames).toHaveBeenCalled());
      expect(screen.queryByRole('region', { name: 'Partidas enviadas' })).toBeNull();
      unmount();
    }
  });
});
