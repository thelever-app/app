import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { YourLeaguesResponseDto } from '@thelever-app/protocol';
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
  yours: { percentage: 63, points: 77 },
};

type YourLeague = YourLeaguesResponseDto['leagues'][number];

/** «Los del insti» plays the classic dilemma: today, what is waiting in it. */
function yourLeague(
  overrides: Partial<YourLeague> = {},
  waiting: Partial<YourLeague['today'][number]> = {},
): YourLeague {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
    today: [{ ambience: 'classic', answered: false, missing: 3, toPredict: [], ...waiting }],
    endsAt: null,
    revealReady: false,
    week: { position: 1, points: 0, closed: false },
    ...overrides,
  };
}

/** 40 % for the lie, 60 % for the truth. */
const PREDICTION = [
  { optionId: 'lie', share: 40 },
  { optionId: 'truth', share: 60 },
];

describe('DailyDilemmas, on the home', () => {
  it('should show the classic and the spicy dilemma of the day, each with its league', async () => {
    // Arrange
    const dailyDilemmas = vi.fn(async () => [
      dailyDilemma(),
      dailyDilemma({ ambience: 'spicy', dilemmaId: 'daily-spicy' }),
    ]);
    const yourLeagues = vi.fn(async () => [
      yourLeague(),
      yourLeague({
        leagueId: 'league-2',
        name: 'Familia',
        dailyDilemmas: ['classic', 'spicy'],
        today: [
          { ambience: 'classic', answered: true, missing: 2, toPredict: [] },
          { ambience: 'spicy', answered: true, missing: 1, toPredict: ['Pablo'] },
        ],
      }),
    ]);

    // Act
    await renderAtRoute(<DailyDilemmas />, { api: fakeRoomApi({ dailyDilemmas, yourLeagues }) });

    // Assert
    const cards = await screen.findAllByTestId('daily-dilemma');
    expect(cards.map(({ dataset }) => dataset.ambience)).toEqual(['classic', 'spicy']);
    expect(within(cards[0]!).getByText('Dilema del día · Clásico')).toBeDefined();
    const [league, family] = within(cards[0]!).getAllByTestId('your-league');
    expect(league!.textContent).toContain('Te toca responder');
    expect(league!.textContent).toContain('Faltan 3 · cierra a medianoche');
    expect(league!.getAttribute('href')).toBe('/league/league-1?dilemma=classic');
    expect(family!.textContent).toContain('Faltan 2 · revelación en curso');
    expect(within(cards[1]!).getByText('+18')).toBeDefined();
    const spicy = within(cards[1]!).getByTestId('your-league');
    expect(spicy.textContent).toContain('Predice a Pablo');
    expect(spicy.getAttribute('href')).toBe('/league/league-2?dilemma=spicy');
    expect(dailyDilemmas).toHaveBeenCalledWith(today(), 'es');
  });

  it('should show the result instead of the vote once voted', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
      }),
    });

    // Assert
    expect((await screen.findByTestId('daily-voted')).textContent).toBe(
      'El 63 % votó lo mismo que tú · 2418 respuestas',
    );
    expect(screen.getByRole('link', { name: 'Ver resultado o compartir' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Votar y ver qué hizo el mundo' })).toBeNull();
  });

  it.each([
    [false, '2.º esta semana · 365 puntos'],
    [true, '2.º la semana pasada · 365 puntos'],
  ])(
    'should show the place in the week once everyone answered, with the week closed %s',
    async (closed, line) => {
      // Act
      await renderAtRoute(<DailyDilemmas />, {
        api: fakeRoomApi({
          dailyDilemmas: async () => [dailyDilemma()],
          yourLeagues: async () => [
            yourLeague(
              { revealReady: true, week: { position: 2, points: 365, closed } },
              { answered: true, missing: 0 },
            ),
          ],
        }),
      });

      // Assert
      const league = await screen.findByTestId('your-league');
      expect(league.textContent).toContain('Ya está la revelación');
      expect(league.textContent).toContain(line);
      expect(league.dataset.yourTurn).toBe('false');
    },
  );

  it('should put the turn of today before the reveal of yesterday', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma()],
        yourLeagues: async () => [yourLeague({ revealReady: true }, { missing: 2 })],
      }),
    });

    // Assert
    const league = await screen.findByTestId('your-league');
    expect(league.textContent).toContain('Te toca responder');
    expect(league.textContent).toContain('Faltan 2 · cierra a medianoche');
    expect(league.textContent).not.toContain('Ya está la revelación');
    expect(league.dataset.yourTurn).toBe('true');
  });
});

describe('DailyScreen', () => {
  function renderDaily(api = fakeRoomApi()) {
    return renderAtRoute(<DailyScreen />, { api, at: '/daily/classic', path: '/daily/:ambience' });
  }

  it('should vote alone, then predict how the world will split as in an anonymous room, and show how it voted', async () => {
    // Arrange
    const castDailyVote = vi.fn(async () => [
      dailyDilemma({ yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN } }),
    ]);
    await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()], castDailyVote }));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    const question = screen.getByRole('heading', {
      name: '¿Cómo crees que se repartirá el mundo?',
    });
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo votó el mundo' }));

    // Assert
    expect(question).toBeDefined();
    expect((await screen.findByTestId('daily-same')).textContent).toBe('El 63 %pensó como tú.');
    expect(screen.getByTestId('daily-prediction-points').dataset.points).toBe('77');
    expect(screen.getByText('77 puntos de 100')).toBeDefined();
    expect(castDailyVote).toHaveBeenCalledWith({
      day: today(),
      ambience: 'classic',
      language: 'es',
      optionId: 'lie',
      worldPrediction: PREDICTION,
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
              worldPrediction: PREDICTION,
              world: { shown: false, answers: 3, needed: 5 },
            },
          }),
        ],
      }),
    );

    // Assert
    const few = await screen.findByTestId('daily-few');
    expect(few.textContent).toContain('Eres de los primeros en votar hoy');
    expect(few.textContent).toContain('El resultado del mundo sale en cuanto haya 5 respuestas');
    expect(screen.queryByTestId('daily-bars')).toBeNull();
  });

  it('should warn that the card shows the vote once the player chooses to show it', async () => {
    // Arrange
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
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
