import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { WorldRankingResponseDto } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { WorldRankingScreen } from '../../src/daily/world-ranking-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const LUCIA = {
  id: 'nickname-lucia',
  nickname: 'Lucía',
  avatar: { face: 'face-03', hair: 'hair-29', color: 'turquoise' },
} as const;

const MAR = {
  id: 'nickname-mar',
  nickname: 'Mar',
  avatar: { face: 'face-05', hair: 'hair-02', color: 'mustard' },
} as const;

function aRanking(overrides: Partial<WorldRankingResponseDto> = {}): WorldRankingResponseDto {
  return {
    week: { from: '2026-12-14', to: '2026-12-20' },
    players: 412,
    mine: { place: 37, points: 312 },
    today: 77,
    nickname: null,
    first: [
      { place: 1, points: 1240, nickname: MAR, yours: false },
      { place: 2, points: 1185, nickname: null, yours: false },
    ],
    lastWeek: { place: 52, players: 380 },
    ...overrides,
  };
}

async function openTheRanking(
  ranking: WorldRankingResponseDto,
  { underEighteen = false, at = '/world-ranking?ambience=classic', ...api } = {} as {
    underEighteen?: boolean;
    at?: string;
  } & Parameters<typeof fakeRoomApi>[0],
) {
  const worldRanking = vi.fn(async () => ranking);
  const rendered = await renderAtRoute(
    <UnderEighteenProvider underEighteen={underEighteen}>
      <WorldRankingScreen />
    </UnderEighteenProvider>,
    { api: fakeRoomApi({ worldRanking, ...api }), at, path: '/world-ranking' },
  );
  await screen.findByTestId('world-ranking-mine');
  return { ...rendered, worldRanking };
}

describe('WorldRankingScreen', () => {
  it('should show where the player stands of how many, the points of today still to count, last week and the first 20', async () => {
    // Act
    await openTheRanking(aRanking());

    // Assert
    expect(screen.getByTestId('world-ranking-place').textContent).toBe('37.º de 412');
    expect(screen.getByText('312 puntos esta semana.')).toBeDefined();
    expect(screen.getByTestId('world-ranking-today').textContent).toBe(
      'Tus 77 puntos de hoy cuentan cuando acabe el día.',
    );
    expect(screen.getByTestId('world-ranking-last-week').textContent).toBe(
      'La semana pasada quedaste 52.º de 380.',
    );
    expect(
      screen.getByText('Del 14 al 20 de diciembre. Cada lunes empieza de cero.'),
    ).toBeDefined();
    const rows = screen.getAllByTestId('world-ranking-row');
    expect(rows.map((row) => row.textContent)).toEqual(['1.ºMar1240', '2.ºAnónimo1185']);
  });

  it('should show the player as anonymous until they choose a world nickname and an avatar', async () => {
    // Arrange
    const chooseWorldNickname = vi.fn(async () => undefined);
    await openTheRanking(aRanking(), { chooseWorldNickname });
    expect(screen.getByTestId('world-ranking-nickname').textContent).toBe('Anónimo');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Elegir nombre y avatar' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu nombre' }), {
      target: { value: 'Lucía' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    // Assert
    await waitFor(() =>
      expect(chooseWorldNickname).toHaveBeenCalledWith('Lucía', expect.any(Object)),
    );
  });

  it('should offer to change the world nickname once chosen', async () => {
    // Act
    await openTheRanking(aRanking({ nickname: LUCIA }));

    // Assert
    expect(screen.getByTestId('world-ranking-nickname').textContent).toBe('Lucía');
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeDefined();
  });

  it('should show the classic and the spicy world ranking to an adult, and only the classic one under 18', async () => {
    // Act
    const adult = await openTheRanking(aRanking());
    const tabs = screen.getAllByRole('tab').map((tab) => tab.dataset.ambience);
    adult.unmount();
    await openTheRanking(aRanking(), {
      underEighteen: true,
      at: '/world-ranking?ambience=spicy',
    });

    // Assert
    expect(tabs).toEqual(['classic', 'spicy']);
    expect(screen.queryAllByRole('tab')).toEqual([]);
    expect(screen.getByTestId('world-ranking').dataset.ambience).toBe('classic');
  });

  it('should report the world nickname of a row of the first 20', async () => {
    // Arrange
    const reportWorldNickname = vi.fn(async () => undefined);
    await openTheRanking(aRanking(), { reportWorldNickname });
    const row = screen.getAllByTestId('world-ranking-row')[0]!;

    // Act
    fireEvent.pointerDown(within(row).getByRole('button', { name: 'Menú de Mar' }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Reportar el apodo' }));
    fireEvent.click(await screen.findByRole('radio', { name: /ofensivo/i }));
    fireEvent.click(screen.getByRole('button', { name: /enviar/i }));

    // Assert
    await waitFor(() =>
      expect(reportWorldNickname).toHaveBeenCalledWith({
        nicknameId: 'nickname-mar',
        reason: 'offensive',
      }),
    );
  });

  it('should show the ranking of the tab chosen though the one left answers after it', async () => {
    // Arrange
    let answerClassic: (ranking: WorldRankingResponseDto) => void = () => undefined;
    const worldRanking = vi.fn((_day: string, ambience: 'classic' | 'spicy') =>
      ambience === 'classic'
        ? new Promise<WorldRankingResponseDto>((resolve) => {
            answerClassic = resolve;
          })
        : Promise.resolve(aRanking({ players: 96 })),
    );
    await renderAtRoute(
      <UnderEighteenProvider underEighteen={false}>
        <WorldRankingScreen />
      </UnderEighteenProvider>,
      {
        api: fakeRoomApi({ worldRanking }),
        at: '/world-ranking?ambience=classic',
        path: '/world-ranking',
      },
    );

    // Act
    fireEvent.click(screen.getByRole('tab', { name: /Picante/ }));
    await waitFor(() =>
      expect(screen.getByTestId('world-ranking-mine').dataset.players).toBe('96'),
    );
    answerClassic(aRanking());
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Assert
    expect(screen.getByTestId('world-ranking').dataset.ambience).toBe('spicy');
    expect(screen.getByTestId('world-ranking-mine').dataset.players).toBe('96');
  });

  it('should say when a report could not be sent', async () => {
    // Arrange
    const reportWorldNickname = vi.fn(async () => Promise.reject(new Error('TestFailure')));
    await openTheRanking(aRanking(), { reportWorldNickname });
    const row = screen.getAllByTestId('world-ranking-row')[0]!;

    // Act
    fireEvent.pointerDown(within(row).getByRole('button', { name: 'Menú de Mar' }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Reportar el apodo' }));
    fireEvent.click(await screen.findByRole('radio', { name: /ofensivo/i }));
    fireEvent.click(screen.getByRole('button', { name: /enviar/i }));

    // Assert
    expect(await screen.findByRole('alert')).toBeDefined();
  });

  it('should say when the player has no points this week yet', async () => {
    // Act
    await openTheRanking(aRanking({ mine: null, today: null, lastWeek: null, first: [] }));

    // Assert
    expect(screen.queryByTestId('world-ranking-place')).toBeNull();
    expect(screen.getByText('Aún sin puntos esta semana.')).toBeDefined();
    expect(screen.getByText('Aún no hay nadie esta semana.')).toBeDefined();
  });
});
