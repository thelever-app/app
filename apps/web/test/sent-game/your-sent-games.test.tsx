import type { YourSentGamesResponseDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { YourSentGames } from '../../src/sent-game/your-sent-games.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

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

function renderWith(sentGames: readonly Game[] | Error) {
  const yourSentGames = vi.fn(async () => {
    if (sentGames instanceof Error) throw sentGames;
    return { sentGames: [...sentGames], serverTime: NOW.toISOString() };
  });
  const api = fakeRoomApi({ yourSentGames });
  return renderAtRoute(<YourSentGames />, { api }).then((rendered) => ({ ...rendered, api }));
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
