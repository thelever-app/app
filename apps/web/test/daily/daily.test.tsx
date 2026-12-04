import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DailyDilemmas } from '../../src/daily/daily-dilemmas.tsx';
import { DailyScreen } from '../../src/daily/daily-screen.tsx';
import { today } from '../../src/daily/device-day.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { dailyDilemma } from '../league/league-fixtures.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

const WORLD_SHOWN = {
  shown: true as const,
  answers: 2418,
  options: [
    { optionId: 'lie', percentage: 63 },
    { optionId: 'truth', percentage: 37 },
  ],
  yours: { percentage: 63, predictionOff: 23 },
};

describe('DailyDilemmas, on the home', () => {
  it('should show the classic and the spicy dilemma of the day, each with its league', async () => {
    // Arrange
    const dailyDilemmas = vi.fn(async () => [
      dailyDilemma(),
      dailyDilemma({ ambience: 'spicy', dilemmaId: 'daily-spicy' }),
    ]);
    const yourLeagues = vi.fn(async () => [
      {
        leagueId: 'league-1',
        name: 'Los del insti',
        ambience: 'classic' as const,
        answered: false,
        missing: 3,
        endsAt: null,
        revealReady: false,
      },
    ]);

    // Act
    await renderAtRoute(<DailyDilemmas />, { api: fakeRoomApi({ dailyDilemmas, yourLeagues }) });

    // Assert
    const cards = await screen.findAllByTestId('daily-dilemma');
    expect(cards.map(({ dataset }) => dataset.ambience)).toEqual(['classic', 'spicy']);
    expect(within(cards[0]!).getByText('Dilema del día · Clásico')).toBeDefined();
    expect(within(cards[0]!).getByTestId('your-league').textContent).toContain(
      'Te toca responder · faltan 3',
    );
    expect(within(cards[1]!).getByRole('link', { name: 'Jugarlo con mi liga' })).toBeDefined();
    expect(dailyDilemmas).toHaveBeenCalledWith(today(), 'es');
  });

  it('should show the result instead of the vote once voted', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({ yours: { optionId: 'lie', worldPrediction: 40, world: WORLD_SHOWN } }),
        ],
      }),
    });

    // Assert
    expect((await screen.findByTestId('daily-voted')).textContent).toBe(
      'El 63 % votó lo mismo que tú',
    );
    expect(screen.queryByRole('link', { name: 'Votar y ver qué hizo el mundo' })).toBeNull();
  });
});

describe('DailyScreen', () => {
  function renderDaily(api = fakeRoomApi()) {
    return renderAtRoute(<DailyScreen />, { api, at: '/daily/classic', path: '/daily/:ambience' });
  }

  it('should vote alone, predicting the world, and show how the world voted', async () => {
    // Arrange
    const castDailyVote = vi.fn(async () => [
      dailyDilemma({ yours: { optionId: 'lie', worldPrediction: 40, world: WORLD_SHOWN } }),
    ]);
    await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()], castDailyVote }));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Mentir por él' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo votó el mundo' }));

    // Assert
    expect((await screen.findByTestId('daily-same')).textContent).toBe(
      'El 63 % votó lo mismo que tú',
    );
    expect(screen.getByTestId('daily-prediction-off').textContent).toBe(
      'Dijiste el 40 % y te quedaste a 23 puntos.',
    );
    expect(castDailyVote).toHaveBeenCalledWith({
      day: today(),
      ambience: 'classic',
      language: 'es',
      optionId: 'lie',
      worldPrediction: 40,
    });
  });

  it('should hide the world result while it has few answers', async () => {
    // Act
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: {
              optionId: 'lie',
              worldPrediction: 40,
              world: { shown: false, answers: 3, needed: 5 },
            },
          }),
        ],
      }),
    );

    // Assert
    expect((await screen.findByTestId('daily-few')).textContent).toContain(
      'Eres de los primeros en votar hoy · El resultado del mundo sale en cuanto haya 5 respuestas',
    );
    expect(screen.queryByTestId('daily-bars')).toBeNull();
  });

  it('should warn that the card shows the vote once the player chooses to show it', async () => {
    // Arrange
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({ yours: { optionId: 'lie', worldPrediction: 40, world: WORLD_SHOWN } }),
        ],
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Compartir el resultado' }));
    expect(screen.queryByTestId('daily-vote-warning')).toBeNull();

    // Act
    fireEvent.click(await screen.findByTestId('daily-show-vote'));

    // Assert
    await waitFor(() =>
      expect(screen.getByTestId('daily-vote-warning').textContent).toBe(
        'Quien vea la tarjeta sabrá qué votaste.',
      ),
    );
  });
});
